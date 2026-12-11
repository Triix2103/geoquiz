(() => {
  "use strict";

  const $ = (s) => document.querySelector(s);
  const WORLD_URL = "https://cdn.jsdelivr.net/npm/world-atlas@2/countries-50m.json";
  const W = 960, H = 520;

  const MODES = {
    pays:      { label: "Pays",      icon: "🗺️", desc: "Nommez tous les pays de la région.", secs: 6, map: true },
    capitales: { label: "Capitales", icon: "🏛️", desc: "Donnez la capitale de chaque pays.", secs: 7, map: true },
    drapeaux:  { label: "Drapeaux",  icon: "🏳️", desc: "Reconnaissez chaque drapeau.",       secs: 6, map: false },
    carte:     { label: "Localiser", icon: "📍", desc: "Cliquez sur le pays demandé.",        secs: 0, map: true },
  };
  const REGIONS = { WORLD: "Monde", ...CONTINENTS };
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
      .replace(/^(l'|l’|la |le |les )/, "")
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
  const byName = (a, b) => a.name.localeCompare(b.name, "fr");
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
      `<div class="hstat"><b>${played}<small style="font-size:.9rem;opacity:.6"> / ${total}</small></b><span>quiz joués</span></div>` +
      `<div class="hstat"><b>${played ? Math.round(sumPct / played) : 0} %</b><span>score moyen</span></div>` +
      `<div class="hstat"><b>${perfect}</b><span>sans faute ★</span></div>`;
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
    $("#player-name").textContent = p || "Choisir un pseudo";
    $("#player-chip").classList.toggle("anon", !p);
  }

  let onPseudoDone = null;
  function openPseudo(then) {
    onPseudoDone = then || null;
    const p = Online.pseudo();
    $("#pseudo-title").textContent = p ? "Changer de pseudo" : "Choisissez votre pseudo";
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
      ? "Points = somme de vos meilleurs pourcentages sur les 28 quiz (max 2800)."
      : `${MODES[RK.mode].icon} ${MODES[RK.mode].label} · ${REGIONS[RK.region]} : meilleur score, puis meilleur temps.`;
    const me = Online.pseudo();
    $("#rk-me").innerHTML = me ? "" :
      `Vous n'êtes pas encore au classement. <button class="link-btn" id="rk-join">Choisir un pseudo</button>`;
    const join = $("#rk-join");
    if (join) join.onclick = () => openPseudo();

    const table = $("#rk-table");
    table.innerHTML = `<tr><td class="rk-empty"><span class="spinner" style="display:inline-block;vertical-align:middle"></span> Chargement…</td></tr>`;
    const tab = RK.tab, mode = RK.mode, region = RK.region;
    try {
      const rows = tab === "global" ? await Online.global(100) : await Online.leaderboard(mode, region, 100);
      if (tab !== RK.tab || mode !== RK.mode || region !== RK.region) return;
      if (!rows.length) {
        table.innerHTML = `<tr><td class="rk-empty">${tab === "global" ? "Personne n'est encore classé." : "Personne n'a encore joué ce quiz."} Soyez le premier !</td></tr>`;
        return;
      }
      if (tab === "global") {
        table.innerHTML = `<tr><th>Rang</th><th>Joueur</th><th class="num">Points</th><th class="num">Quiz</th><th class="num">★</th></tr>` +
          rows.map((r) => `<tr class="${r.pseudo === me ? "me" : ""}"><td class="rank">${medal(r.rank)}</td><td>${esc(r.pseudo)}</td>` +
            `<td class="num">${r.points}</td><td class="num">${r.quizzes}</td><td class="num">${r.perfect}</td></tr>`).join("");
      } else {
        table.innerHTML = `<tr><th>Rang</th><th>Joueur</th><th class="num">Score</th><th class="num">Temps</th></tr>` +
          rows.map((r) => `<tr class="${r.pseudo === me ? "me" : ""}"><td class="rank">${medal(r.rank)}</td><td>${esc(r.pseudo)}</td>` +
            `<td class="num">${r.score} / ${r.total}</td><td class="num">${fmt(r.time_s)}</td></tr>`).join("");
      }
      const mine = rows.find((r) => r.pseudo === me);
      if (me && mine) $("#rk-me").innerHTML = `Vous êtes <b>${medal(mine.rank)}</b> sur ${rows.length}${rows.length >= 100 ? "+" : ""}, ${esc(me)} !`;
    } catch (err) {
      table.innerHTML = `<tr><td class="rk-empty">${esc(err.message)}</td></tr>`;
    }
  }

  // Après une partie : envoi du score et rang obtenu
  async function reportOnline(mode, region, sc, total, time) {
    const box = $("#result-online");
    if (!Online.pseudo()) {
      box.innerHTML = `<button class="link-btn" id="ro-join">Choisissez un pseudo</button> pour apparaître au classement.`;
      $("#ro-join").onclick = () => openPseudo(async () => {
        await Online.submit(mode, region, sc, total, time).catch(() => {});
        reportOnline(mode, region, sc, total, time);
      });
      return;
    }
    if (sc === 0) { box.textContent = ""; return; }
    box.textContent = "Envoi au classement…";
    try {
      await Online.submit(mode, region, sc, total, time);
      const rows = await Online.leaderboard(mode, region, 200);
      const mine = rows.find((r) => r.pseudo === Online.pseudo());
      box.innerHTML = mine
        ? `Classement de ce quiz : <b>#${mine.rank}</b> sur ${rows.length}${rows.length >= 200 ? "+" : ""}`
        : "Score enregistré.";
    } catch (err) {
      box.textContent = err.message;
    }
  }

  // ---------- Duels ----------
  const quizLabel = (mode, region) => `${MODES[mode].icon} ${MODES[mode].label} · ${REGIONS[region]}`;
  const outcome = (my, myT, their, theirT) =>
    my > their || (my === their && myT < theirT) ? "win" : my === their && myT === theirT ? "draw" : "loss";
  const OUTCOME_TXT = { win: "Victoire", loss: "Défaite", draw: "Égalité" };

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

  async function refreshDuelBadge() {
    const badge = $("#duel-badge");
    if (!Online.pseudo()) { badge.hidden = true; return; }
    try {
      const n = (await Online.duels()).filter((d) => d.role === "received" && d.status === "pending").length;
      badge.textContent = n;
      badge.hidden = n === 0;
    } catch { badge.hidden = true; }
  }

  async function loadDuels() {
    const me = Online.pseudo();
    $("#du-login").hidden = !!me;
    $("#du-main").hidden = !me;
    $("#duel-record").innerHTML = "";
    if (!me) {
      $("#du-login").innerHTML = `Pour défier quelqu'un, il vous faut un pseudo. <button class="link-btn" id="du-join">Choisir un pseudo</button>`;
      $("#du-join").onclick = () => openPseudo(loadDuels);
      return;
    }
    const lists = { todo: $("#du-todo"), wait: $("#du-wait"), done: $("#du-done") };
    for (const el of Object.values(lists)) el.innerHTML = `<div class="duel-empty">Chargement…</div>`;
    let rows;
    try {
      rows = await Online.duels();
    } catch (err) {
      for (const el of Object.values(lists)) el.innerHTML = `<div class="duel-empty">${esc(err.message)}</div>`;
      return;
    }
    const todo = rows.filter((d) => d.role === "received" && d.status === "pending");
    const wait = rows.filter((d) => d.role === "sent" && d.status === "pending");
    const done = rows.filter((d) => d.status !== "pending");

    const rec = { win: 0, draw: 0, loss: 0 };
    for (const d of done) if (d.status === "done") rec[outcome(d.my_score, d.my_time, d.their_score, d.their_time)]++;
    $("#duel-record").innerHTML =
      `<div class="stat"><span class="label">Victoires</span><span class="value" style="color:var(--good)">${rec.win}</span></div>` +
      `<div class="stat"><span class="label">Nuls</span><span class="value">${rec.draw}</span></div>` +
      `<div class="stat"><span class="label">Défaites</span><span class="value" style="color:var(--miss)">${rec.loss}</span></div>`;
    $("#du-todo-n").textContent = todo.length || "";
    $("#duel-badge").textContent = todo.length;
    $("#duel-badge").hidden = todo.length === 0;

    lists.todo.innerHTML = todo.length ? "" : `<div class="duel-empty">Aucun défi reçu pour l'instant.</div>`;
    for (const d of todo) {
      const card = document.createElement("div");
      card.className = "duel-card todo";
      card.innerHTML = `<div class="duel-info"><div class="duel-who">${esc(d.other)} vous défie !</div>` +
        `<div class="duel-quiz">${quizLabel(d.mode, d.region)}</div></div>` +
        `<button class="btn ghost-danger" data-act="no">Refuser</button><button class="btn primary" data-act="go">Relever le défi</button>`;
      card.querySelector('[data-act="go"]').onclick = () =>
        openGame(d.mode, d.region, { id: d.id, opponent: d.other }).then(startGame);
      card.querySelector('[data-act="no"]').onclick = async () => {
        if (!confirm(`Refuser le défi de ${d.other} ?`)) return;
        await Online.declineDuel(d.id).catch(() => {});
        loadDuels();
      };
      lists.todo.appendChild(card);
    }

    lists.wait.innerHTML = wait.length ? wait.map((d) =>
      `<div class="duel-card"><div class="duel-info"><div class="duel-who">vs ${esc(d.other)}</div>` +
      `<div class="duel-quiz">${quizLabel(d.mode, d.region)}</div></div>` +
      `<div class="duel-score">${d.my_score} / ${d.total}<small>${fmt(d.my_time)} · son tour</small></div></div>`
    ).join("") : `<div class="duel-empty">Aucun défi en attente.</div>`;

    lists.done.innerHTML = done.length ? done.slice(0, 30).map((d) => {
      if (d.status === "declined") {
        return `<div class="duel-card declined"><div class="duel-info"><div class="duel-who">vs ${esc(d.other)}</div>` +
          `<div class="duel-quiz">${quizLabel(d.mode, d.region)}</div></div><span class="duel-tag">Refusé</span></div>`;
      }
      const o = outcome(d.my_score, d.my_time, d.their_score, d.their_time);
      return `<div class="duel-card ${o}"><div class="duel-info"><div class="duel-who">vs ${esc(d.other)}</div>` +
        `<div class="duel-quiz">${quizLabel(d.mode, d.region)}</div></div>` +
        `<div class="duel-score">${d.my_score} – ${d.their_score}<small>${fmt(d.my_time)} – ${fmt(d.their_time)}</small></div>` +
        `<span class="duel-tag ${o}">${OUTCOME_TXT[o]}</span></div>`;
    }).join("") : `<div class="duel-empty">Aucun duel terminé.</div>`;
  }

  async function startNewDuel(e) {
    e.preventDefault();
    const err = $("#duel-error");
    err.textContent = "";
    const name = $("#duel-opponent").value.trim();
    if (!name) { err.textContent = "Indiquez le pseudo de votre adversaire."; return; }
    if (name.toLowerCase() === (Online.pseudo() || "").toLowerCase()) {
      err.textContent = "Vous ne pouvez pas vous défier vous-même !"; return;
    }
    $("#duel-go").disabled = true;
    try {
      const found = await Online.findPlayer(name);
      if (!found) { err.textContent = "Aucun joueur ne porte ce pseudo."; return; }
      await openGame($("#duel-mode").value, $("#duel-region").value, { opponent: found });
      startGame();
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
    const box = $("#result-online");
    box.textContent = "Envoi du duel…";
    Online.submit(mode, region, sc, total, time).catch(() => {});
    try {
      if (duel.id) {
        const res = await Online.playDuel(duel.id, sc, total, time);
        const rows = await Online.duels();
        const d = rows.find((r) => r.id === duel.id);
        const vs = d ? ` (${sc} contre ${d.their_score}${sc === d.their_score ? `, ${fmt(time)} contre ${fmt(d.their_time)}` : ""})` : "";
        box.innerHTML = res === "win" ? `⚔️ <b>Victoire</b> contre ${esc(duel.opponent)} !${vs}`
          : res === "draw" ? `⚔️ <b>Égalité parfaite</b> avec ${esc(duel.opponent)} !${vs}`
          : `⚔️ <b>Défaite</b> contre ${esc(duel.opponent)}…${vs}`;
        $("#result-title").textContent = res === "win" ? "Duel gagné ! 🏆" : res === "draw" ? "Égalité !" : "Duel perdu";
      } else {
        await Online.createDuel(duel.opponent, mode, region, sc, total, time);
        box.innerHTML = `⚔️ Défi envoyé à <b>${esc(duel.opponent)}</b> ! Le résultat apparaîtra dans l'onglet Duels.`;
      }
      refreshDuelBadge();
    } catch (err) {
      box.textContent = err.message;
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
    if (duel) {
      $("#duel-banner").textContent = duel.id
        ? `⚔️ Duel : vous relevez le défi de ${duel.opponent}`
        : `⚔️ Duel : votre score sera envoyé à ${duel.opponent}`;
    }
    $("#quiz-title").textContent = `${m.icon} ${m.label} · ${REGIONS[region]}`;
    $("#quiz-desc").textContent = mode === "carte"
      ? `Cliquez sur les ${items.length} pays un par un. 3 essais par pays.`
      : `${m.desc} ${items.length} réponses, ${fmt(S.limit)} pour jouer.`;
    $("#timer-label").textContent = mode === "carte" ? "Temps" : "Restant";
    $("#timer").textContent = fmt(S.limit);
    $("#feedback").textContent = "";
    $("#feedback").className = "feedback";

    $("#start").hidden = false;
    $("#start").textContent = "▶ Commencer";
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
      $("#map-loading-text").textContent = "Chargement de la carte…";
      try {
        await loadWorld();
        if (!S || S.mode !== mode || S.region !== region) return;
        drawMap(region, items);
        $("#map-loading").hidden = true;
      } catch (err) {
        $("#map-loading-text").textContent = "Impossible de charger la carte (connexion internet ?).";
      }
    }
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
      if (force && S.answers.has(k)) flashFeedback("Déjà trouvé !", "bad");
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
    $("#prompt").innerHTML = `Cliquez sur : <b>${esc(S.current.name)}</b>` +
      (S.current.dot ? ' <span class="muted">(petit pays : un point)</span>' : "");
    updateScore();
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
      flashFeedback(`✘ C'était ${esc(clicked.name)}. ${esc(S.current.name)} clignote en rouge.`, "bad");
      nextTarget();
    } else {
      flashFeedback(`✘ Ça, c'est ${esc(clicked.name)}. Encore ${3 - S.tries} essai(s).`, "bad");
    }
  }

  function skipTarget() {
    if (!S || !S.current || S.ended) return;
    S.queue.push(S.current);
    nextTarget();
  }

  // ---------- Tableau ----------
  function groupHead(sec, label, list) {
    const h = document.createElement("h3");
    h.innerHTML = `<span>${label}</span><span class="count"></span>`;
    sec.prepend(h);
    S.groups.push({ el: h.querySelector(".count"), codes: list.map((c) => c.code) });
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
        card.innerHTML = `<img loading="lazy" alt="Drapeau à deviner" src="https://flagcdn.com/w160/${c.code}.png"><div class="cap"></div>`;
        grid.appendChild(card);
      }
      board.appendChild(grid);
      return;
    }

    if (mode === "carte") {
      board.innerHTML = `<div class="legend">
        <span><i style="background:var(--good)"></i>1er essai</span>
        <span><i style="background:var(--ok)"></i>2e essai</span>
        <span><i style="background:var(--meh)"></i>3e essai</span>
        <span><i style="background:var(--miss)"></i>Raté</span>
        <span>Molette / pincement pour zoomer, glisser pour déplacer.</span></div>`;
      return;
    }

    const groups = region === "WORLD"
      ? Object.keys(CONTINENTS).map((k) => [CONTINENTS[k], items.filter((c) => c.cont === k)])
      : [[REGIONS[region], items]];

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
    $("#start").textContent = "↻ Rejouer";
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
    $("#result-title").textContent =
      pct === 100 ? "Parfait ! 🎉" : pct >= 80 ? "Excellent !" : pct >= 50 ? "Bien joué !" :
      timeUp ? "Temps écoulé !" : completed ? "Terminé !" : "Partie terminée";
    $("#result-detail").textContent =
      `${sc} / ${total} ${S.mode === "carte" ? "au premier essai" : "trouvés"} en ${fmt(time)}` +
      (!(isBest && sc > 0) && prev ? ` · record : ${prev.score} / ${prev.total}` : "");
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
  $("#rk-mode").innerHTML = Object.entries(MODES).map(([k, m]) => `<option value="${k}">${m.icon} ${m.label}</option>`).join("");
  $("#rk-region").innerHTML = Object.entries(REGIONS).map(([k, r]) => `<option value="${k}">${r}</option>`).join("");
  $("#rk-mode").addEventListener("change", (e) => { RK.mode = e.target.value; loadRanking(); });
  $("#rk-region").addEventListener("change", (e) => { RK.region = e.target.value; loadRanking(); });

  // Duels
  $("#nav-duels").addEventListener("click", showDuels);
  $("#du-back").addEventListener("click", showMenu);
  $("#duel-form").addEventListener("submit", startNewDuel);
  $("#duel-opponent").addEventListener("input", suggestPlayers);
  $("#duel-mode").innerHTML = $("#rk-mode").innerHTML;
  $("#duel-region").innerHTML = $("#rk-region").innerHTML;
  $("#duel-region").value = "EU";
  setInterval(() => { if (!document.hidden) refreshDuelBadge(); }, 60000);

  initMap();
  renderMenu();
  updatePlayerChip();
  Online.refresh().then(() => { updatePlayerChip(); refreshDuelBadge(); }).catch(() => {});
  if (!Online.pseudo() && !localStorage.getItem("geoquiz:asked")) setTimeout(() => openPseudo(), 700);
  loadWorld().catch(() => {}); // préchargement
})();
