(() => {
  "use strict";

  const $ = (s) => document.querySelector(s);
  const WORLD_URL = "https://cdn.jsdelivr.net/npm/world-atlas@2/countries-50m.json";
  const W = 960, H = 520;

  // Les libellés suivent la langue choisie (getters)
  const mkMode = (key, icon, secs, map) => ({
    icon, secs, map,
    get label() { return t("mode." + key); },
    get desc() { return t("mode." + key + ".desc"); },
  });
  const MODES = {
    pays: mkMode("pays", "🗺️", 6, true),
    capitales: mkMode("capitales", "🏛️", 7, true),
    drapeaux: mkMode("drapeaux", "🏳️", 6, false),
    carte: mkMode("carte", "📍", 0, true),
  };
  const REGIONS = {};
  for (const k of ["WORLD", ...Object.keys(CONTINENTS)]) {
    Object.defineProperty(REGIONS, k, { enumerable: true, get: () => t("region." + k) });
  }
  // Cadrage de la carte : [lonMin, latMin, lonMax, latMax] + rotation éventuelle
  const VIEWS = {
    WORLD: { bbox: [-170, -56, 180, 80] },
    EU: { bbox: [-24, 34, 42, 71] },
    AF: { bbox: [-20, -36, 56, 38] },
    AS: { bbox: [26, -11, 148, 55] },
    NA: { bbox: [-168, 7, -55, 72] },
    SA: { bbox: [-84, -56, -33, 13] },
    OC: { bbox: [110, -48, 192, 12], rotate: -160 },
  };

  const BY_CODE = new Map(COUNTRIES.map((c) => [c.code, c]));
  const BY_NUM = new Map(COUNTRIES.filter((c) => c.num).map((c) => [c.num, c.code]));

  // ---------- Utilitaires ----------
  function norm(s) {
    return s
      .toLowerCase()
      .normalize("NFD").replace(/[̀-ͯ]/g, "")
      .replace(/œ/g, "oe").replace(/æ/g, "ae")
      .trim()
      .replace(/^(l'|l’|la |le |les |the )/, "")
      .replace(/[^a-z0-9]/g, "");
  }
  const fmt = (s) => {
    s = Math.max(0, Math.round(s));
    return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
  };
  const shuffle = (a) => {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const byName = (a, b) => a.name.localeCompare(b.name, getLang());
  const esc = (s) => s.replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
  const bestKey = (mode, region) => `geoquiz:${mode}:${region}`;
  const getBest = (mode, region) => {
    try { return JSON.parse(localStorage.getItem(bestKey(mode, region))); } catch { return null; }
  };
  function itemsFor(region) {
    return COUNTRIES.filter((c) => region === "WORLD" || c.cont === region);
  }

  // ---------- Menu ----------
  function renderMenu() {
    const root = $("#modes");
    root.innerHTML = "";
    let played = 0, perfect = 0, sumPct = 0, total = 0;
    for (const [mode, m] of Object.entries(MODES)) {
      const card = document.createElement("div");
      card.className = "mode-card";
      card.style.setProperty("--c", `var(--c-${mode})`);
      card.innerHTML = `<div class="mode-head" data-icon="${m.icon}"><div class="mode-icon">${m.icon}</div>` +
        `<h3>${m.label}</h3><p>${m.desc}</p></div><div class="region-list"></div>`;
      const list = card.querySelector(".region-list");
      for (const [region, label] of Object.entries(REGIONS)) {
        total++;
        const n = itemsFor(region).length;
        const best = getBest(mode, region);
        const pct = best ? Math.round((100 * best.score) / best.total) : null;
        if (pct !== null) { played++; sumPct += pct; if (pct === 100) perfect++; }
        const btn = document.createElement("button");
        btn.className = "region-btn";
        btn.innerHTML =
          `<span class="region-name">${label}<small>${n}</small></span>` +
          `<span class="region-meta">${pct === null ? "" : `<span class="${pct === 100 ? "done" : ""}">${pct === 100 ? "★ " : ""}${pct} %</span>`}<span class="go">→</span></span>` +
          (pct === null ? "" : `<span class="minibar"><i style="width:${pct}%"></i></span>`);
        btn.addEventListener("click", () => openGame(mode, region));
        list.appendChild(btn);
      }
      root.appendChild(card);
    }
    $("#hero-stats").innerHTML =
      `<div class="hstat"><b>${played}<small style="font-size:.9rem;opacity:.6"> / ${total}</small></b><span>${t("hero.played")}</span></div>` +
      `<div class="hstat"><b>${played ? Math.round(sumPct / played) : 0} %</b><span>${t("hero.avg")}</span></div>` +
      `<div class="hstat"><b>${perfect}</b><span>${t("hero.perfect")}</span></div>`;
  }

  function showMenu() {
    stopTimer();
    S = null;
    document.body.dataset.mode = "";
    $("#result").hidden = true;
    $("#game").hidden = true;
    $("#ranking").hidden = true;
    $("#duels").hidden = true;
    $("#menu").hidden = false;
    renderMenu();
    refreshDuelBadge();
    window.scrollTo(0, 0);
  }

  // ---------- Joueur ----------
  function updatePlayerChip() {
    const p = Online.pseudo();
    $("#player-name").textContent = p || t("chip.none");
    $("#player-chip").classList.toggle("anon", !p);
  }

  let onPseudoDone = null;
  function openPseudo(then) {
    onPseudoDone = then || null;
    const p = Online.pseudo();
    $("#pseudo-title").textContent = t(p ? "ps.change" : "ps.choose");
    $("#pseudo-input").value = p || "";
    $("#pseudo-error").textContent = "";
    $("#pseudo-modal").hidden = false;
    setTimeout(() => $("#pseudo-input").focus(), 50);
  }
  function closePseudo() {
    $("#pseudo-modal").hidden = true;
    localStorage.setItem("geoquiz:asked", "1");
  }

  // Envoie les records déjà faits sur ce PC au classement
  async function syncLocalBests() {
    for (const mode of Object.keys(MODES)) {
      for (const region of Object.keys(REGIONS)) {
        const b = getBest(mode, region);
        if (b && b.score > 0) {
          await Online.submit(mode, region, b.score, b.total, b.time).catch(() => {});
        }
      }
    }
  }

  async function savePseudo(e) {
    e.preventDefault();
    const name = $("#pseudo-input").value;
    const first = !Online.token();
    $("#pseudo-ok").disabled = true;
    $("#pseudo-error").textContent = "";
    try {
      await Online.register(name);
      closePseudo();
      updatePlayerChip();
      if (first) await syncLocalBests();
      if (onPseudoDone) onPseudoDone();
      if (!$("#ranking").hidden) loadRanking();
    } catch (err) {
      $("#pseudo-error").textContent = err.message;
    } finally {
      $("#pseudo-ok").disabled = false;
    }
  }

  // ---------- Classement ----------
  const RK = { tab: "global", mode: "pays", region: "WORLD" };

  function showRanking(mode, region) {
    if (S && S.started && !S.ended) endGame(false);
    stopTimer();
    if (mode) { RK.tab = "quiz"; RK.mode = mode; RK.region = region; }
    $("#result").hidden = true;
    $("#menu").hidden = true;
    $("#game").hidden = true;
    $("#duels").hidden = true;
    $("#ranking").hidden = false;
    document.body.dataset.mode = RK.tab === "quiz" ? RK.mode : "";
    window.scrollTo(0, 0);
    loadRanking();
  }

  const medal = (r) => (r <= 3 ? `<span class="medal">${["🥇", "🥈", "🥉"][r - 1]}</span>` : `#${r}`);

  async function loadRanking() {
    document.querySelectorAll("#rk-tabs button").forEach((b) => b.classList.toggle("active", b.dataset.tab === RK.tab));
    $("#rk-pickers").hidden = RK.tab !== "quiz";
    $("#rk-mode").value = RK.mode;
    $("#rk-region").value = RK.region;
    document.body.dataset.mode = RK.tab === "quiz" ? RK.mode : "";
    $("#rk-sub").textContent = RK.tab === "global"
      ? t("rk.subGlobal")
      : t("rk.subQuiz", { quiz: quizLabel(RK.mode, RK.region) });
    const me = Online.pseudo();
    $("#rk-me").innerHTML = me ? "" :
      `${t("rk.notRanked")} <button class="link-btn" id="rk-join">${t("chip.none")}</button>`;
    const join = $("#rk-join");
    if (join) join.onclick = () => openPseudo();

    const table = $("#rk-table");
    table.innerHTML = `<tr><td class="rk-empty"><span class="spinner" style="display:inline-block;vertical-align:middle"></span> ${t("rk.loading")}</td></tr>`;
    const tab = RK.tab, mode = RK.mode, region = RK.region;
    try {
      const rows = tab === "global" ? await Online.global(100) : await Online.leaderboard(mode, region, 100);
      if (tab !== RK.tab || mode !== RK.mode || region !== RK.region) return;
      if (!rows.length) {
        table.innerHTML = `<tr><td class="rk-empty">${t(tab === "global" ? "rk.emptyGlobal" : "rk.emptyQuiz")}</td></tr>`;
        return;
      }
      if (tab === "global") {
        table.innerHTML = `<tr><th>${t("rk.rank")}</th><th>${t("rk.player")}</th><th class="num">${t("rk.points")}</th><th class="num">${t("rk.quizzes")}</th><th class="num">★</th></tr>` +
          rows.map((r) => `<tr class="${r.pseudo === me ? "me" : ""}"><td class="rank">${medal(r.rank)}</td><td>${esc(r.pseudo)}</td>` +
            `<td class="num">${r.points}</td><td class="num">${r.quizzes}</td><td class="num">${r.perfect}</td></tr>`).join("");
      } else {
        table.innerHTML = `<tr><th>${t("rk.rank")}</th><th>${t("rk.player")}</th><th class="num">${t("rk.score")}</th><th class="num">${t("rk.time")}</th></tr>` +
          rows.map((r) => `<tr class="${r.pseudo === me ? "me" : ""}"><td class="rank">${medal(r.rank)}</td><td>${esc(r.pseudo)}</td>` +
            `<td class="num">${r.score} / ${r.total}</td><td class="num">${fmt(r.time_s)}</td></tr>`).join("");
      }
      const mine = rows.find((r) => r.pseudo === me);
      if (me && mine) $("#rk-me").innerHTML = t("rk.you", { rank: medal(mine.rank), n: rows.length + (rows.length >= 100 ? "+" : ""), name: esc(me) });
    } catch (err) {
      table.innerHTML = `<tr><td class="rk-empty">${esc(err.message)}</td></tr>`;
    }
  }

  // Message sous le score : gardé sous forme de fonction pour être retraduit au changement de langue
  let onlineMsg = null, onlineJoin = null;
  function setOnline(fn) {
    onlineMsg = fn;
    $("#result-online").innerHTML = fn ? fn() : "";
    const join = $("#ro-join");
    if (join) join.onclick = onlineJoin;
  }
  const errText = (err) => esc(t(err.code && I18N.fr["err." + err.code] ? "err." + err.code : "err.server"));

  // Après une partie : envoi du score et rang obtenu
  async function reportOnline(mode, region, sc, total, time) {
    if (!Online.pseudo()) {
      onlineJoin = () => openPseudo(async () => {
        await Online.submit(mode, region, sc, total, time).catch(() => {});
        reportOnline(mode, region, sc, total, time);
      });
      setOnline(() => `<button class="link-btn" id="ro-join">${t("ro.join")}</button>${t("ro.joinTail")}`);
      return;
    }
    if (sc === 0) { setOnline(null); return; }
    setOnline(() => t("ro.sending"));
    try {
      await Online.submit(mode, region, sc, total, time);
      const rows = await Online.leaderboard(mode, region, 200);
      const mine = rows.find((r) => r.pseudo === Online.pseudo());
      const n = rows.length + (rows.length >= 200 ? "+" : "");
      setOnline(() => mine ? t("ro.rank", { rank: mine.rank, n }) : t("ro.saved"));
    } catch (err) {
      setOnline(() => errText(err));
    }
  }

  // ---------- Duels ----------
  const quizLabel = (mode, region) => `${MODES[mode].icon} ${MODES[mode].label} · ${REGIONS[region]}`;
  const outcome = (my, myT, their, theirT) =>
    my > their || (my === their && myT < theirT) ? "win" : my === their && myT === theirT ? "draw" : "loss";
  const outcomeTxt = (o) => t("du." + o);

  function showDuels() {
    if (S && S.started && !S.ended) endGame(false);
    stopTimer();
    $("#result").hidden = true;
    $("#menu").hidden = true;
    $("#game").hidden = true;
    $("#ranking").hidden = true;
    $("#duels").hidden = false;
    document.body.dataset.mode = "";
    window.scrollTo(0, 0);
    loadDuels();
  }

  // Duels où c'est à moi d'agir : invitation reçue à accepter, ou duel accepté pas encore joué
  const isTodo = (d) => (d.status === "invited" && d.role === "received") || (d.status === "accepted" && !d.i_played);

  async function refreshDuelBadge() {
    const badge = $("#duel-badge");
    if (!Online.pseudo()) { badge.hidden = true; return; }
    try {
      const n = (await Online.duels()).filter(isTodo).length;
      badge.textContent = n;
      badge.hidden = n === 0;
    } catch { badge.hidden = true; }
  }

  function duelCard(d, cls, who, right) {
    const card = document.createElement("div");
    card.className = "duel-card " + cls;
    card.innerHTML = `<div class="duel-info"><div class="duel-who">${who}</div>` +
      `<div class="duel-quiz">${quizLabel(d.mode, d.region)}</div></div>${right}`;
    return card;
  }

  async function loadDuels() {
    const me = Online.pseudo();
    $("#du-login").hidden = !!me;
    $("#du-main").hidden = !me;
    $("#duel-record").innerHTML = "";
    if (!me) {
      $("#du-login").innerHTML = `${t("du.login")} <button class="link-btn" id="du-join">${t("chip.none")}</button>`;
      $("#du-join").onclick = () => openPseudo(loadDuels);
      return;
    }
    const lists = { todo: $("#du-todo"), wait: $("#du-wait"), done: $("#du-done") };
    for (const el of Object.values(lists)) el.innerHTML = `<div class="duel-empty">${t("du.loading")}</div>`;
    let rows;
    try {
      rows = await Online.duels();
    } catch (err) {
      for (const el of Object.values(lists)) el.innerHTML = `<div class="duel-empty">${errText(err)}</div>`;
      return;
    }
    const todo = rows.filter(isTodo);
    const wait = rows.filter((d) => !isTodo(d) && (d.status === "invited" || d.status === "accepted"));
    const done = rows.filter((d) => ["done", "declined", "cancelled"].includes(d.status));

    const rec = { win: 0, draw: 0, loss: 0 };
    for (const d of done) if (d.status === "done") rec[outcome(d.my_score, d.my_time, d.their_score, d.their_time)]++;
    $("#duel-record").innerHTML =
      `<div class="stat"><span class="label">${t("du.wins")}</span><span class="value" style="color:var(--good)">${rec.win}</span></div>` +
      `<div class="stat"><span class="label">${t("du.draws")}</span><span class="value">${rec.draw}</span></div>` +
      `<div class="stat"><span class="label">${t("du.losses")}</span><span class="value" style="color:var(--miss)">${rec.loss}</span></div>`;
    $("#du-todo-n").textContent = todo.length || "";
    $("#duel-badge").textContent = todo.length;
    $("#duel-badge").hidden = todo.length === 0;

    const act = async (fn) => {
      try { await fn(); } catch (err) { alert(err.message); }
      loadDuels();
    };

    // À vous de jouer : accepter / refuser une invitation, ou jouer un duel accepté
    lists.todo.innerHTML = todo.length ? "" : `<div class="duel-empty">${t("du.noTodo")}</div>`;
    for (const d of todo) {
      let card;
      if (d.status === "invited") {
        card = duelCard(d, "todo", t("du.invites", { name: esc(d.other) }),
          `<button class="btn ghost-danger" data-act="no">${t("du.decline")}</button>` +
          `<button class="btn primary" data-act="yes">✔ ${t("du.accept")}</button>`);
        card.querySelector('[data-act="yes"]').onclick = () => act(() => Online.respondDuel(d.id, true));
        card.querySelector('[data-act="no"]').onclick = () => {
          if (confirm(t("du.confirmDecline", { name: d.other }))) act(() => Online.respondDuel(d.id, false));
        };
      } else {
        const status = d.they_played ? t("du.theyPlayed", { name: esc(d.other) }) : t("du.ready", { name: esc(d.other) });
        card = duelCard(d, "todo", status, `<button class="btn primary" data-act="play">${t("du.play")}</button>`);
        card.querySelector('[data-act="play"]').onclick = () => openGame(d.mode, d.region, { id: d.id, opponent: d.other });
      }
      lists.todo.appendChild(card);
    }

    // En attente : invitation envoyée sans réponse, ou j'ai joué et l'autre pas encore
    lists.wait.innerHTML = wait.length ? "" : `<div class="duel-empty">${t("du.noWait")}</div>`;
    for (const d of wait) {
      let card;
      if (d.status === "invited") {
        card = duelCard(d, "", t("du.invited", { name: esc(d.other) }),
          `<span class="duel-score"><small>${t("du.waitAnswer")}</small></span>` +
          `<button class="btn ghost-danger" data-act="cancel">${t("du.cancel")}</button>`);
        card.querySelector('[data-act="cancel"]').onclick = () => {
          if (confirm(t("du.confirmCancel", { name: d.other }))) act(() => Online.cancelDuel(d.id));
        };
      } else {
        card = duelCard(d, "", `vs ${esc(d.other)}`,
          `<div class="duel-score">${d.my_score} / ${d.total}<small>${fmt(d.my_time)} · ${t("du.theirTurn")}</small></div>`);
      }
      lists.wait.appendChild(card);
    }

    lists.done.innerHTML = done.length ? done.slice(0, 30).map((d) => {
      if (d.status !== "done") {
        return `<div class="duel-card declined"><div class="duel-info"><div class="duel-who">vs ${esc(d.other)}</div>` +
          `<div class="duel-quiz">${quizLabel(d.mode, d.region)}</div></div>` +
          `<span class="duel-tag">${t(d.status === "declined" ? "du.declined" : "du.cancelled")}</span></div>`;
      }
      const o = outcome(d.my_score, d.my_time, d.their_score, d.their_time);
      return `<div class="duel-card ${o}"><div class="duel-info"><div class="duel-who">vs ${esc(d.other)}</div>` +
        `<div class="duel-quiz">${quizLabel(d.mode, d.region)}</div></div>` +
        `<div class="duel-score">${d.my_score} – ${d.their_score}<small>${fmt(d.my_time)} – ${fmt(d.their_time)}</small></div>` +
        `<span class="duel-tag ${o}">${outcomeTxt(o)}</span></div>`;
    }).join("") : `<div class="duel-empty">${t("du.noDone")}</div>`;
  }

  // Nouveau défi : envoie seulement une invitation ; personne ne joue avant qu'elle soit acceptée
  async function startNewDuel(e) {
    e.preventDefault();
    const err = $("#duel-error");
    err.textContent = "";
    err.classList.remove("ok");
    const name = $("#duel-opponent").value.trim();
    if (!name) { err.textContent = t("du.needName"); return; }
    if (name.toLowerCase() === (Online.pseudo() || "").toLowerCase()) {
      err.textContent = t("err.duel_soi_meme"); return;
    }
    $("#duel-go").disabled = true;
    try {
      const found = await Online.findPlayer(name);
      if (!found) { err.textContent = t("err.adversaire_inconnu"); return; }
      await Online.createDuel(found, $("#duel-mode").value, $("#duel-region").value);
      $("#duel-opponent").value = "";
      err.classList.add("ok");
      err.textContent = t("du.sentOk", { name: found });
      loadDuels();
    } catch (x) {
      err.textContent = x.message;
    } finally {
      $("#duel-go").disabled = false;
    }
  }

  let searchTimer = null;
  function suggestPlayers() {
    clearTimeout(searchTimer);
    const q = $("#duel-opponent").value.trim();
    if (!q) return;
    searchTimer = setTimeout(async () => {
      const rows = await Online.searchPlayers(q).catch(() => []);
      const me = (Online.pseudo() || "").toLowerCase();
      $("#duel-players").innerHTML = rows.filter((r) => r.pseudo.toLowerCase() !== me)
        .map((r) => `<option value="${esc(r.pseudo)}">`).join("");
    }, 250);
  }

  async function reportDuel(duel, mode, region, sc, total, time) {
    setOnline(() => t("du.sending"));
    Online.submit(mode, region, sc, total, time).catch(() => {});
    try {
      const res = await Online.playDuel(duel.id, sc, total, time);
      if (res === "waiting") {
        setOnline(() => t("du.waiting", { name: esc(duel.opponent) }));
      } else {
        const rows = await Online.duels();
        const d = rows.find((r) => r.id === duel.id);
        const vs = () => d ? t("du.vs", {
          a: sc, b: d.their_score,
          times: sc === d.their_score ? t("du.vsTime", { a: fmt(time), b: fmt(d.their_time) }) : "",
        }) : "";
        const key = res === "win" ? "Win" : res === "draw" ? "Draw" : "Loss";
        setOnline(() => t("du.res" + key, { name: esc(duel.opponent), vs: vs() }));
        $("#result-title").textContent = t("du.title" + key);
        if (S && S.res) S.res.duelKey = key;
      }
      refreshDuelBadge();
    } catch (err) {
      setOnline(() => errText(err));
    }
  }

  // ---------- Carte ----------
  let worldFeatures = null;
  let svg, gRoot, zoom;

  async function loadWorld() {
    if (worldFeatures) return worldFeatures;
    const topo = await fetch(WORLD_URL).then((r) => {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    });
    worldFeatures = topojson.feature(topo, topo.objects.countries).features;
    for (const f of worldFeatures) {
      f.code = BY_NUM.get(f.id) || (f.properties && f.properties.name === "Kosovo" ? "xk" : null);
    }
    return worldFeatures;
  }

  function initMap() {
    svg = d3.select("#map").attr("viewBox", `0 0 ${W} ${H}`);
    gRoot = svg.append("g");
    zoom = d3.zoom()
      .scaleExtent([1, 60])
      .translateExtent([[-W * 0.2, -H * 0.2], [W * 1.2, H * 1.2]])
      .on("zoom", (e) => {
        gRoot.attr("transform", e.transform);
        gRoot.selectAll("circle.dot")
          .attr("r", 4.5 / Math.sqrt(e.transform.k))
          .attr("stroke-width", 1 / e.transform.k);
      });
    svg.call(zoom).on("dblclick.zoom", null);
    $("#zin").onclick = () => svg.transition().call(zoom.scaleBy, 1.6);
    $("#zout").onclick = () => svg.transition().call(zoom.scaleBy, 1 / 1.6);
    $("#zreset").onclick = () => svg.transition().call(zoom.transform, d3.zoomIdentity);
  }

  function drawMap(region, items) {
    const v = VIEWS[region];
    const proj = d3.geoNaturalEarth1().rotate([v.rotate || 0, 0]);
    const [x0, y0, x1, y1] = v.bbox;
    const pts = [];
    for (let i = 0; i <= 12; i++) for (let j = 0; j <= 12; j++) {
      pts.push([x0 + ((x1 - x0) * i) / 12, y0 + ((y1 - y0) * j) / 12]);
    }
    proj.fitExtent([[12, 12], [W - 12, H - 12]], { type: "MultiPoint", coordinates: pts });
    const path = d3.geoPath(proj);
    const inSet = new Set(items.map((c) => c.code));

    gRoot.selectAll("*").remove();
    svg.call(zoom.transform, d3.zoomIdentity);
    gRoot.append("path").datum({ type: "Sphere" }).attr("class", "sphere").attr("d", path);
    gRoot.append("g").selectAll("path")
      .data(worldFeatures)
      .join("path")
      .attr("d", path)
      .attr("class", (f) => "country" + (f.code && inSet.has(f.code) ? " active" : ""))
      .attr("data-code", (f) => (f.code && inSet.has(f.code) ? f.code : null));
    gRoot.append("g").selectAll("circle")
      .data(items.filter((c) => c.dot))
      .join("circle")
      .attr("class", "dot")
      .attr("data-code", (c) => c.code)
      .attr("cx", (c) => proj(c.dot)[0])
      .attr("cy", (c) => proj(c.dot)[1])
      .attr("r", 4.5)
      .attr("stroke-width", 1);

    gRoot.selectAll("[data-code]").on("click", (e) => {
      const code = e.currentTarget.getAttribute("data-code");
      if (code) onMapClick(code);
    });
  }

  function paint(code, cls) {
    if (!gRoot) return;
    gRoot.selectAll(`[data-code="${code}"]`)
      .classed("found ok meh miss flash-wrong flash-target", false)
      .classed(cls, !!cls);
  }

  function addTitles() {
    gRoot.selectAll("[data-code]").each(function () {
      const c = BY_CODE.get(this.getAttribute("data-code"));
      d3.select(this).selectAll("title").remove();
      d3.select(this).append("title").text(c.name + " — " + c.capital);
    });
  }

  // ---------- Partie ----------
  let S = null;
  let timerId = null;

  function stopTimer() {
    if (timerId) clearInterval(timerId);
    timerId = null;
  }

  async function openGame(mode, region, duel = null) {
    stopTimer();
    const m = MODES[mode];
    const items = itemsFor(region);
    S = {
      mode, region, items, duel,
      found: new Set(),
      results: new Map(), // mode carte : code -> found|ok|meh|miss
      started: false, ended: false,
      elapsed: 0,
      limit: m.secs ? Math.ceil((items.length * m.secs) / 30) * 30 : 0,
      answers: new Map(),
      keys: [],
      queue: [], current: null, tries: 0,
      pending: null,
    };

    // Index des réponses acceptées
    if (mode !== "carte") {
      for (const c of items) {
        const list = mode === "capitales" ? c.capAliases : c.aliases;
        for (const a of list) {
          const k = norm(a);
          if (!k) continue;
          if (!S.answers.has(k)) S.answers.set(k, []);
          if (!S.answers.get(k).includes(c.code)) S.answers.get(k).push(c.code);
        }
      }
      S.keys = [...S.answers.keys()];
    }

    document.body.dataset.mode = mode;
    $("#menu").hidden = true;
    $("#ranking").hidden = true;
    $("#duels").hidden = true;
    $("#result").hidden = true;
    $("#game").hidden = false;
    $("#timer-box").classList.remove("warn");
    $("#duel-banner").hidden = !duel;
    gameTexts();
    $("#timer").textContent = fmt(S.limit);
    $("#feedback").textContent = "";
    $("#feedback").className = "feedback";

    $("#start").hidden = false;
    $("#input-wrap").hidden = mode === "carte";
    $("#answer").disabled = true;
    $("#answer").value = "";
    $("#prompt").hidden = true;
    $("#skip").hidden = true;
    $("#giveup").hidden = true;

    renderBoard();
    updateScore();
    window.scrollTo(0, 0);

    $("#map-wrap").hidden = !m.map;
    $("#map-wrap").classList.toggle("clickable", mode === "carte");
    if (m.map) {
      $("#map-loading").hidden = false;
      const txt = $("#map-loading-text");
      txt.dataset.i18n = "map.loading"; // retraduit par applyStatic()
      txt.textContent = t("map.loading");
      try {
        await loadWorld();
        if (!S || S.mode !== mode || S.region !== region) return;
        drawMap(region, items);
        $("#map-loading").hidden = true;
      } catch (err) {
        txt.dataset.i18n = "map.error";
        txt.textContent = t("map.error");
      }
    }
  }

  // Textes de l'écran de jeu (rappelée au changement de langue)
  function gameTexts() {
    const { mode, region, items, duel } = S;
    const m = MODES[mode];
    if (duel) {
      $("#duel-banner").textContent = t("duel.banner", { name: duel.opponent });
    }
    $("#quiz-title").textContent = quizLabel(mode, region);
    $("#quiz-desc").textContent = mode === "carte"
      ? t("game.descClick", { n: items.length })
      : t("game.descType", { desc: m.desc, n: items.length, time: fmt(S.limit) });
    $("#timer-label").textContent = t(mode === "carte" ? "game.time" : "game.left");
    $("#start").textContent = t(S.ended ? "game.replay" : "game.start");
  }

  function startGame() {
    if (!S || S.started) return;
    if (S.mode === "carte" && !worldFeatures) return;
    S.started = true;
    $("#start").hidden = true;
    $("#giveup").hidden = false;
    if (S.mode === "carte") {
      S.queue = shuffle(S.items);
      $("#prompt").hidden = false;
      $("#skip").hidden = false;
      nextTarget();
    } else {
      $("#answer").disabled = false;
      $("#answer").focus();
    }
    const t0 = Date.now();
    timerId = setInterval(() => {
      S.elapsed = (Date.now() - t0) / 1000;
      if (S.limit) {
        const left = S.limit - S.elapsed;
        $("#timer").textContent = fmt(left);
        $("#timer-box").classList.toggle("warn", left <= 30);
        if (left <= 0) endGame(false);
      } else {
        $("#timer").textContent = fmt(S.elapsed);
      }
    }, 250);
  }

  function score() {
    if (S.mode === "carte") return [...S.results.values()].filter((r) => r === "found").length;
    return S.found.size;
  }
  function updateScore() {
    $("#score").textContent = `${score()} / ${S.items.length}`;
    const done = S.mode === "carte" ? S.results.size : S.found.size;
    $("#progress-fill").style.width = `${(100 * done) / S.items.length}%`;
    for (const g of S.groups || []) {
      g.el.textContent = `${g.codes.filter((c) => S.found.has(c)).length} / ${g.codes.length}`;
    }
  }

  // ---------- Saisie ----------
  function tryAnswer(force) {
    if (!S || !S.started || S.ended) return;
    clearTimeout(S.pending);
    const input = $("#answer");
    const k = norm(input.value);
    if (!k) return;
    const codes = (S.answers.get(k) || []).filter((c) => !S.found.has(c));
    if (!codes.length) {
      if (force && S.answers.has(k)) flashFeedback(t("game.already"), "bad");
      return;
    }
    // "Niger" vs "Nigeria" : on attend un peu si la saisie peut encore devenir une autre réponse
    if (!force) {
      const ambiguous = S.keys.some((o) => o !== k && o.startsWith(k) &&
        S.answers.get(o).some((c) => !S.found.has(c) && !codes.includes(c)));
      if (ambiguous) {
        S.pending = setTimeout(() => tryAnswer(true), 900);
        return;
      }
    }
    input.value = "";
    input.classList.remove("hit");
    void input.offsetWidth;
    input.classList.add("hit");
    for (const code of codes) markFound(code);
    const names = codes.map((c) => {
      const x = BY_CODE.get(c);
      return S.mode === "capitales" ? `${x.capital} (${x.name})` : x.name;
    });
    flashFeedback(`✔ ${esc(names.join(", "))}`, "good");
    if (S.found.size === S.items.length) endGame(true);
  }

  function markFound(code) {
    S.found.add(code);
    paint(code, "found");
    const c = BY_CODE.get(code);
    const cell = document.getElementById("cell-" + code);
    if (cell) {
      cell.classList.add("found");
      const label = cell.querySelector(".cap") || cell.querySelector("td:last-child") || cell;
      label.textContent = S.mode === "capitales" ? c.capital : c.name;
    }
    updateScore();
  }

  let fbTimer = null;
  function flashFeedback(msg, cls) {
    const fb = $("#feedback");
    fb.innerHTML = msg;
    fb.className = "feedback " + (cls || "");
    clearTimeout(fbTimer);
    fbTimer = setTimeout(() => { fb.textContent = ""; fb.className = "feedback"; }, 2200);
  }

  // ---------- Mode carte ----------
  function nextTarget() {
    S.current = S.queue.shift() || null;
    S.tries = 0;
    if (!S.current) return endGame(true);
    promptText();
    updateScore();
  }
  function promptText() {
    if (!S || !S.current) return;
    $("#prompt").innerHTML = t("game.clickOn", { name: esc(S.current.name) }) +
      (S.current.dot ? ` <span class="muted">${t("game.smallDot")}</span>` : "");
  }

  function onMapClick(code) {
    if (!S || S.mode !== "carte" || !S.started || S.ended || !S.current) return;
    const target = S.current.code;
    if (code === target) {
      const r = ["found", "ok", "meh"][S.tries];
      S.results.set(target, r);
      paint(target, r);
      flashFeedback(`✔ ${esc(S.current.name)}`, "good");
      nextTarget();
      return;
    }
    S.tries++;
    const clicked = BY_CODE.get(code);
    if (!S.results.has(code)) {
      paint(code, "flash-wrong");
      setTimeout(() => { if (!S || !S.results.has(code)) paint(code, null); }, 600);
    }
    if (S.tries >= 3) {
      S.results.set(target, "miss");
      paint(target, "miss");
      gRoot.selectAll(`[data-code="${target}"]`).classed("flash-target", true);
      flashFeedback(t("game.wasIt", { clicked: esc(clicked.name), target: esc(S.current.name) }), "bad");
      nextTarget();
    } else {
      flashFeedback(t("game.thatIs", { clicked: esc(clicked.name), n: 3 - S.tries }), "bad");
    }
  }

  function skipTarget() {
    if (!S || !S.current || S.ended) return;
    S.queue.push(S.current);
    nextTarget();
  }

  // ---------- Tableau ----------
  function groupHead(sec, key, list) {
    const h = document.createElement("h3");
    h.innerHTML = `<span class="g-name" data-region="${key}">${REGIONS[key]}</span><span class="count"></span>`;
    sec.prepend(h);
    S.groups.push({ el: h.querySelector(".count"), codes: list.map((c) => c.code) });
  }

  const legendHtml = () => `<div class="legend">
        <span><i style="background:var(--good)"></i>${t("legend.1")}</span>
        <span><i style="background:var(--ok)"></i>${t("legend.2")}</span>
        <span><i style="background:var(--meh)"></i>${t("legend.3")}</span>
        <span><i style="background:var(--miss)"></i>${t("legend.miss")}</span>
        <span>${t("legend.help")}</span></div>`;

  // Change la langue des noms déjà affichés sur le tableau, sans perdre la partie
  function relabelBoard() {
    const board = $("#board");
    if (S.mode === "carte") { board.innerHTML = legendHtml(); return; }
    board.querySelectorAll(".g-name").forEach((el) => { el.textContent = REGIONS[el.dataset.region]; });
    board.querySelectorAll(".flag-card img").forEach((img) => { img.alt = t("game.flagAlt"); });
    for (const c of S.items) {
      const cell = document.getElementById("cell-" + c.code);
      if (!cell) continue;
      if (S.mode === "capitales") cell.querySelector("td").textContent = c.name;
      if (cell.classList.contains("found") || cell.classList.contains("miss")) {
        const label = cell.querySelector(".cap") || cell.querySelector("td:last-child") || cell;
        label.textContent = S.mode === "capitales" ? c.capital : c.name;
      }
    }
  }

  function renderBoard() {
    const board = $("#board");
    board.innerHTML = "";
    S.groups = [];
    const { mode, region, items } = S;

    if (mode === "drapeaux") {
      const grid = document.createElement("div");
      grid.className = "flags";
      for (const c of shuffle(items)) {
        const card = document.createElement("div");
        card.className = "flag-card";
        card.id = "cell-" + c.code;
        card.innerHTML = `<img loading="lazy" alt="${t("game.flagAlt")}" src="https://flagcdn.com/w160/${c.code}.png"><div class="cap"></div>`;
        grid.appendChild(card);
      }
      board.appendChild(grid);
      return;
    }

    if (mode === "carte") {
      board.innerHTML = legendHtml();
      return;
    }

    const groups = region === "WORLD"
      ? Object.keys(CONTINENTS).map((k) => [k, items.filter((c) => c.cont === k)])
      : [[region, items]];

    if (mode === "capitales") {
      const wrap = document.createElement("div");
      for (const [label, list] of groups) {
        const sec = document.createElement("div");
        sec.className = "group";
        groupHead(sec, label, list);
        const sorted = list.slice().sort(byName);
        const half = Math.ceil(sorted.length / 2);
        const cols = document.createElement("div");
        cols.className = "caps-cols";
        for (const part of [sorted.slice(0, half), sorted.slice(half)]) {
          if (!part.length) continue;
          const t = document.createElement("table");
          t.className = "caps";
          t.innerHTML = part.map((c) => `<tr id="cell-${c.code}"><td>${esc(c.name)}</td><td></td></tr>`).join("");
          cols.appendChild(t);
        }
        sec.appendChild(cols);
        wrap.appendChild(sec);
      }
      board.appendChild(wrap);
      return;
    }

    // mode pays
    for (const [label, list] of groups) {
      const sec = document.createElement("div");
      sec.className = "group";
      sec.innerHTML = `<div class="cells"></div>`;
      groupHead(sec, label, list);
      const cells = sec.querySelector(".cells");
      for (const c of list.slice().sort(byName)) {
        const d = document.createElement("div");
        d.className = "cell";
        d.id = "cell-" + c.code;
        cells.appendChild(d);
      }
      board.appendChild(sec);
    }
  }

  // ---------- Fin ----------
  function endGame(completed) {
    if (!S || S.ended) return;
    S.ended = true;
    clearTimeout(S.pending);
    stopTimer();
    $("#answer").disabled = true;
    $("#skip").hidden = true;
    $("#giveup").hidden = true;
    $("#prompt").hidden = true;
    $("#start").hidden = false;
    $("#start").textContent = t("game.replay");
    $("#timer-box").classList.remove("warn");

    // Révéler les réponses manquantes
    for (const c of S.items) {
      if (S.mode === "carte") {
        if (!S.results.has(c.code)) { S.results.set(c.code, "miss"); paint(c.code, "miss"); }
        continue;
      }
      if (S.found.has(c.code)) continue;
      paint(c.code, "miss");
      const cell = document.getElementById("cell-" + c.code);
      if (cell) {
        cell.classList.add("miss");
        const label = cell.querySelector(".cap") || cell.querySelector("td:last-child") || cell;
        label.textContent = S.mode === "capitales" ? c.capital : c.name;
      }
    }
    if (gRoot && MODES[S.mode].map) addTitles();
    updateScore();

    const sc = score();
    const total = S.items.length;
    const time = S.limit ? Math.min(S.elapsed, S.limit) : S.elapsed;
    const prev = getBest(S.mode, S.region);
    const isBest = !prev || sc > prev.score || (sc === prev.score && time < prev.time);
    if (isBest && sc > 0) {
      localStorage.setItem(bestKey(S.mode, S.region), JSON.stringify({ score: sc, total, time }));
    }

    const pct = Math.round((100 * sc) / total);
    const timeUp = S.limit && S.elapsed >= S.limit;
    S.res = { pct, timeUp, completed, sc, total, time, prev, isBest };
    resultTexts();
    $("#result-badge").hidden = !(isBest && sc > 0 && prev);
    const ring = $("#ring-fg");
    const C = 2 * Math.PI * 52;
    ring.style.transition = "none";
    ring.style.strokeDashoffset = C;
    $("#result").hidden = false;
    void ring.getBoundingClientRect();
    ring.style.transition = "";
    ring.style.strokeDashoffset = C * (1 - pct / 100);
    // compteur animé
    const t0 = performance.now();
    const tick = (t) => {
      const k = Math.min(1, (t - t0) / 1000);
      $("#result-score").textContent = `${Math.round(pct * (1 - Math.pow(1 - k, 3)))} %`;
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    if (S.duel) reportDuel(S.duel, S.mode, S.region, sc, total, time);
    else reportOnline(S.mode, S.region, sc, total, time);
  }

  function resultTexts() {
    const { pct, timeUp, completed, sc, total, time, prev, isBest, duelKey } = S.res;
    $("#result-title").textContent = duelKey ? t("du.title" + duelKey) : t(
      pct === 100 ? "res.perfect" : pct >= 80 ? "res.excellent" : pct >= 50 ? "res.good" :
      timeUp ? "res.timeUp" : completed ? "res.done" : "res.over");
    $("#result-detail").textContent =
      t("res.detail", { sc, total, what: t(S.mode === "carte" ? "res.firstTry" : "res.found"), time: fmt(time) }) +
      (!(isBest && sc > 0) && prev ? t("res.record", { s: prev.score, t: prev.total }) : "");
  }

  // ---------- Langue ----------
  function fillSelects() {
    const modes = Object.entries(MODES).map(([k, m]) => `<option value="${k}">${m.icon} ${m.label}</option>`).join("");
    const regions = Object.entries(REGIONS).map(([k, r]) => `<option value="${k}">${r}</option>`).join("");
    for (const [sel, html] of [["#rk-mode", modes], ["#duel-mode", modes], ["#rk-region", regions], ["#duel-region", regions]]) {
      const el = $(sel), v = el.value;
      el.innerHTML = html;
      if (v) el.value = v;
    }
  }

  function onLangChange() {
    fillSelects();
    updatePlayerChip();
    if (!$("#pseudo-modal").hidden) $("#pseudo-title").textContent = t(Online.pseudo() ? "ps.change" : "ps.choose");
    if (!$("#menu").hidden) renderMenu();
    if (!$("#ranking").hidden) loadRanking();
    if (!$("#duels").hidden) loadDuels();
    if (S && !$("#game").hidden) {
      gameTexts();
      relabelBoard();
      promptText();
      if (gRoot && S.ended && MODES[S.mode].map) addTitles();
      if (S.res) { resultTexts(); setOnline(onlineMsg); }
    }
  }

  // ---------- Événements ----------
  $("#home-link").addEventListener("click", (e) => { e.preventDefault(); showMenu(); });
  $("#back").addEventListener("click", showMenu);
  $("#start").addEventListener("click", () => {
    if (S && S.ended) openGame(S.mode, S.region).then(startGame);
    else startGame();
  });
  $("#giveup").addEventListener("click", () => endGame(false));
  $("#skip").addEventListener("click", skipTarget);
  $("#answer").addEventListener("input", () => tryAnswer(false));
  $("#answer").addEventListener("keydown", (e) => { if (e.key === "Enter") tryAnswer(true); });
  $("#replay").addEventListener("click", () => openGame(S.mode, S.region).then(startGame));
  $("#back-menu").addEventListener("click", showMenu);
  $("#see-answers").addEventListener("click", () => { $("#result").hidden = true; });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !$("#result").hidden) $("#result").hidden = true;
  });

  // Joueur & classement
  $("#player-chip").addEventListener("click", () => openPseudo());
  $("#pseudo-form").addEventListener("submit", savePseudo);
  $("#pseudo-later").addEventListener("click", closePseudo);
  $("#nav-ranking").addEventListener("click", () => showRanking());
  $("#rk-back").addEventListener("click", showMenu);
  $("#result-ranking").addEventListener("click", () => showRanking(S.mode, S.region));
  document.querySelectorAll("#rk-tabs button").forEach((b) =>
    b.addEventListener("click", () => { RK.tab = b.dataset.tab; loadRanking(); }));
  fillSelects();
  $("#rk-mode").addEventListener("change", (e) => { RK.mode = e.target.value; loadRanking(); });
  $("#rk-region").addEventListener("change", (e) => { RK.region = e.target.value; loadRanking(); });

  // Duels
  $("#nav-duels").addEventListener("click", showDuels);
  $("#du-back").addEventListener("click", showMenu);
  $("#duel-form").addEventListener("submit", startNewDuel);
  $("#duel-opponent").addEventListener("input", suggestPlayers);
  $("#duel-region").value = "EU";
  setInterval(() => { if (!document.hidden) refreshDuelBadge(); }, 60000);

  // Langue
  document.querySelectorAll(".lang-switch button").forEach((b) =>
    b.addEventListener("click", () => setLang(b.dataset.lang)));
  document.addEventListener("langchange", onLangChange);
  applyStatic();

  initMap();
  renderMenu();
  updatePlayerChip();
  Online.refresh().then(() => { updatePlayerChip(); refreshDuelBadge(); }).catch(() => {});
  if (!Online.pseudo() && !localStorage.getItem("geoquiz:asked")) setTimeout(() => openPseudo(), 700);
  loadWorld().catch(() => {}); // préchargement
})();
