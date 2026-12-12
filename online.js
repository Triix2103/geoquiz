// Classement en ligne (Supabase). La clé ci-dessous est publique par conception :
// la base n'est accessible qu'au travers de fonctions qui valident chaque envoi.
const Online = (() => {
  const URL = "https://xbyoqvhsqgovxopshbiv.supabase.co";
  const KEY = "sb_publishable_37hyHQBWz9PxVrVRvFO5Nw_3PflSaWq";
  const K_TOKEN = "geoquiz:token";
  const K_PSEUDO = "geoquiz:pseudo";

  // Codes d'erreur renvoyés par le serveur (messages traduits dans i18n.js)
  const ERRORS = ["pseudo_pris", "pseudo_longueur", "pseudo_caracteres", "adversaire_inconnu",
    "duel_soi_meme", "trop_de_duels", "duel_introuvable", "duel_termine", "duel_pas_accepte", "duel_deja_joue"];

  function uuid() {
    if (crypto.randomUUID) return crypto.randomUUID();
    const b = crypto.getRandomValues(new Uint8Array(16));
    b[6] = (b[6] & 0x0f) | 0x40; b[8] = (b[8] & 0x3f) | 0x80;
    const h = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
    return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
  }

  async function rpc(fn, args) {
    const r = await fetch(`${URL}/rest/v1/rpc/${fn}`, {
      method: "POST",
      headers: { apikey: KEY, "Content-Type": "application/json" },
      body: JSON.stringify(args),
    });
    const data = await r.json().catch(() => null);
    if (!r.ok) {
      const code = data && data.message;
      const err = new Error(t(ERRORS.includes(code) ? "err." + code : "err.server"));
      err.code = code;
      throw err;
    }
    return data;
  }

  const token = () => localStorage.getItem(K_TOKEN);
  const pseudo = () => localStorage.getItem(K_PSEUDO);

  async function register(name) {
    const t = token() || uuid();
    const saved = await rpc("register_player", { p_token: t, p_pseudo: name });
    localStorage.setItem(K_TOKEN, t);
    localStorage.setItem(K_PSEUDO, saved);
    return saved;
  }

  // Au chargement : vérifie que le joueur existe toujours côté serveur
  async function refresh() {
    const t = token();
    if (!t) return null;
    const p = await rpc("get_player", { p_token: t });
    if (p) localStorage.setItem(K_PSEUDO, p);
    else if (pseudo()) await register(pseudo()).catch(() => localStorage.removeItem(K_PSEUDO));
    return pseudo();
  }

  async function submit(mode, region, score, total, time) {
    if (!token() || !pseudo()) return null;
    return rpc("submit_score", {
      p_token: token(), p_mode: mode, p_region: region,
      p_score: score, p_total: total, p_time: Math.round(time * 10) / 10,
    });
  }

  const leaderboard = (mode, region, limit = 50) =>
    rpc("get_leaderboard", { p_mode: mode, p_region: region, p_limit: limit });
  const global = (limit = 50) => rpc("get_global_ranking", { p_limit: limit });

  // ---------- Duels ----------
  const t10 = (x) => Math.round(x * 10) / 10;
  const findPlayer = (name) => rpc("find_player", { p_pseudo: name });
  const searchPlayers = (q) => rpc("search_players", { p_query: q, p_limit: 8 });
  const duels = () => (token() ? rpc("get_duels", { p_token: token() }) : Promise.resolve([]));
  // Une invitation : l'adversaire doit l'accepter avant que quiconque joue
  const createDuel = (opponent, mode, region) =>
    rpc("create_duel", { p_token: token(), p_opponent: opponent, p_mode: mode, p_region: region });
  const respondDuel = (id, accept) => rpc("respond_duel", { p_token: token(), p_id: id, p_accept: accept });
  const cancelDuel = (id) => rpc("cancel_duel", { p_token: token(), p_id: id });
  const playDuel = (id, score, total, time) =>
    rpc("play_duel", { p_token: token(), p_id: id, p_score: score, p_total: total, p_time: t10(time) });

  return {
    token, pseudo, register, refresh, submit, leaderboard, global,
    findPlayer, searchPlayers, duels, createDuel, respondDuel, cancelDuel, playDuel,
  };
})();
