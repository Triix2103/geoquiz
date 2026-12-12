// Traductions FR / EN. La langue choisie est mémorisée dans le navigateur.
const I18N = {
  fr: {
    "doc.title": "GéoQuiz — quiz de géographie",
    "nav.duels": "Duels",
    "nav.ranking": "Classement",
    "nav.lang": "Langue",
    "chip.title": "Votre pseudo",
    "chip.none": "Choisir un pseudo",
    "hero.eyebrow": "Quiz de géographie chronométrés",
    "hero.h1": 'Jusqu\'où va votre <span class="grad">géographie</span>&nbsp;?',
    "hero.lead": "Pays, capitales, drapeaux, carte : tapez vos réponses à toute vitesse, elles sont validées sans majuscules ni accents (en français ou en anglais).",
    "hero.played": "quiz joués",
    "hero.avg": "score moyen",
    "hero.perfect": "sans faute ★",

    "mode.pays": "Pays", "mode.pays.desc": "Nommez tous les pays de la région.",
    "mode.capitales": "Capitales", "mode.capitales.desc": "Donnez la capitale de chaque pays.",
    "mode.drapeaux": "Drapeaux", "mode.drapeaux.desc": "Reconnaissez chaque drapeau.",
    "mode.carte": "Localiser", "mode.carte.desc": "Cliquez sur le pays demandé.",
    "region.WORLD": "Monde", "region.AF": "Afrique", "region.EU": "Europe", "region.AS": "Asie",
    "region.NA": "Amérique du Nord", "region.SA": "Amérique du Sud", "region.OC": "Océanie",

    "back.title": "Retour aux quiz",
    "game.score": "Score",
    "game.time": "Temps",
    "game.left": "Restant",
    "game.start": "▶ Commencer",
    "game.replay": "↻ Rejouer",
    "game.placeholder": "Tapez une réponse…",
    "game.skip": "Passer ↷",
    "game.giveup": "Abandonner",
    "game.descClick": "Cliquez sur les {n} pays un par un. 3 essais par pays.",
    "game.descType": "{desc} {n} réponses, {time} pour jouer.",
    "game.already": "Déjà trouvé !",
    "game.clickOn": "Cliquez sur : <b>{name}</b>",
    "game.smallDot": "(petit pays : un point)",
    "game.wasIt": "✘ C'était {clicked}. {target} clignote en rouge.",
    "game.thatIs": "✘ Ça, c'est {clicked}. Encore {n} essai(s).",
    "game.flagAlt": "Drapeau à deviner",
    "legend.1": "1er essai", "legend.2": "2e essai", "legend.3": "3e essai", "legend.miss": "Raté",
    "legend.help": "Molette / pincement pour zoomer, glisser pour déplacer.",
    "duel.bannerAccept": "⚔️ Duel : vous relevez le défi de {name}",
    "duel.bannerSend": "⚔️ Duel : votre score sera envoyé à {name}",

    "map.aria": "Carte du monde",
    "map.zin": "Zoomer", "map.zout": "Dézoomer", "map.reset": "Recentrer",
    "map.loading": "Chargement de la carte…",
    "map.error": "Impossible de charger la carte (connexion internet ?).",

    "rk.title": "🏆 Classement",
    "rk.sub": "Les meilleurs joueurs de GéoQuiz.",
    "rk.global": "Général",
    "rk.quiz": "Par quiz",
    "rk.subGlobal": "Points = somme de vos meilleurs pourcentages sur les 28 quiz (max 2800).",
    "rk.subQuiz": "{quiz} : meilleur score, puis meilleur temps.",
    "rk.notRanked": "Vous n'êtes pas encore au classement.",
    "rk.loading": "Chargement…",
    "rk.emptyGlobal": "Personne n'est encore classé. Soyez le premier !",
    "rk.emptyQuiz": "Personne n'a encore joué ce quiz. Soyez le premier !",
    "rk.rank": "Rang", "rk.player": "Joueur", "rk.points": "Points", "rk.quizzes": "Quiz",
    "rk.score": "Score", "rk.time": "Temps",
    "rk.you": "Vous êtes <b>{rank}</b> sur {n}, {name} !",

    "ro.join": "Choisissez un pseudo",
    "ro.joinTail": " pour apparaître au classement.",
    "ro.sending": "Envoi au classement…",
    "ro.rank": "Classement de ce quiz : <b>#{rank}</b> sur {n}",
    "ro.saved": "Score enregistré.",

    "du.title": "⚔️ Duels",
    "du.desc": "Défiez un joueur : vous jouez d'abord, puis il joue le même quiz. Le meilleur score gagne (à égalité, le plus rapide).",
    "du.new": "Nouveau défi",
    "du.opponent": "Adversaire",
    "du.opponentPh": "Pseudo du joueur",
    "du.quiz": "Quiz",
    "du.region": "Région",
    "du.go": "⚔️ Jouer et défier",
    "du.todo": "🔥 À vous de jouer",
    "du.wait": "⏳ En attente de l'adversaire",
    "du.done": "📜 Duels terminés",
    "du.login": "Pour défier quelqu'un, il vous faut un pseudo.",
    "du.loading": "Chargement…",
    "du.wins": "Victoires", "du.draws": "Nuls", "du.losses": "Défaites",
    "du.win": "Victoire", "du.loss": "Défaite", "du.draw": "Égalité",
    "du.noTodo": "Aucun défi reçu pour l'instant.",
    "du.noWait": "Aucun défi en attente.",
    "du.noDone": "Aucun duel terminé.",
    "du.challenges": "{name} vous défie !",
    "du.decline": "Refuser",
    "du.accept": "Relever le défi",
    "du.confirmDecline": "Refuser le défi de {name} ?",
    "du.theirTurn": "son tour",
    "du.declined": "Refusé",
    "du.needName": "Indiquez le pseudo de votre adversaire.",
    "du.sending": "Envoi du duel…",
    "du.vs": " ({a} contre {b}{times})",
    "du.vsTime": ", {a} contre {b}",
    "du.resWin": "⚔️ <b>Victoire</b> contre {name} !{vs}",
    "du.resDraw": "⚔️ <b>Égalité parfaite</b> avec {name} !{vs}",
    "du.resLoss": "⚔️ <b>Défaite</b> contre {name}…{vs}",
    "du.titleWin": "Duel gagné ! 🏆",
    "du.titleDraw": "Égalité !",
    "du.titleLoss": "Duel perdu",
    "du.sent": "⚔️ Défi envoyé à <b>{name}</b> ! Le résultat apparaîtra dans l'onglet Duels.",

    "ps.choose": "Choisissez votre pseudo",
    "ps.change": "Changer de pseudo",
    "ps.desc": "Il apparaîtra dans le classement. Ce navigateur s'en souviendra : pas de mot de passe.",
    "ps.placeholder": "Votre pseudo",
    "ps.later": "Plus tard",
    "ps.ok": "C'est parti",

    "res.perfect": "Parfait ! 🎉", "res.excellent": "Excellent !", "res.good": "Bien joué !",
    "res.timeUp": "Temps écoulé !", "res.done": "Terminé !", "res.over": "Partie terminée",
    "res.detail": "{sc} / {total} {what} en {time}",
    "res.firstTry": "au premier essai", "res.found": "trouvés",
    "res.record": " · record : {s} / {t}",
    "res.badge": "🏆 Nouveau record",
    "res.see": "Voir les réponses",
    "res.replay": "↻ Rejouer",
    "res.other": "Autres quiz",
    "res.ranking": "🏆 Classement",

    "footer": 'Carte : Natural Earth via world-atlas · Drapeaux : flagcdn.com · <a href="https://github.com/Triix2103/geoquiz" target="_blank" rel="noopener">Code sur GitHub</a>',

    "err.pseudo_pris": "Ce pseudo est déjà pris.",
    "err.pseudo_longueur": "Le pseudo doit faire entre 3 et 20 caractères.",
    "err.pseudo_caracteres": "Lettres, chiffres, espaces, « . », « _ » et « - » uniquement.",
    "err.adversaire_inconnu": "Aucun joueur ne porte ce pseudo.",
    "err.duel_soi_meme": "Vous ne pouvez pas vous défier vous-même !",
    "err.trop_de_duels": "Vous avez déjà 30 défis en attente.",
    "err.duel_introuvable": "Ce duel n'existe plus.",
    "err.duel_termine": "Ce duel est déjà terminé.",
    "err.server": "Le serveur de classement ne répond pas.",
  },

  en: {
    "doc.title": "GéoQuiz — geography quizzes",
    "nav.duels": "Duels",
    "nav.ranking": "Leaderboard",
    "nav.lang": "Language",
    "chip.title": "Your username",
    "chip.none": "Pick a username",
    "hero.eyebrow": "Timed geography quizzes",
    "hero.h1": 'How far does your <span class="grad">geography</span> go?',
    "hero.lead": "Countries, capitals, flags, map: type your answers as fast as you can. Capitals and accents don't matter, and answers work in English or French.",
    "hero.played": "quizzes played",
    "hero.avg": "average score",
    "hero.perfect": "perfect ★",

    "mode.pays": "Countries", "mode.pays.desc": "Name every country in the region.",
    "mode.capitales": "Capitals", "mode.capitales.desc": "Give the capital of each country.",
    "mode.drapeaux": "Flags", "mode.drapeaux.desc": "Recognise every flag.",
    "mode.carte": "Locate", "mode.carte.desc": "Click on the requested country.",
    "region.WORLD": "World", "region.AF": "Africa", "region.EU": "Europe", "region.AS": "Asia",
    "region.NA": "North America", "region.SA": "South America", "region.OC": "Oceania",

    "back.title": "Back to quizzes",
    "game.score": "Score",
    "game.time": "Time",
    "game.left": "Left",
    "game.start": "▶ Start",
    "game.replay": "↻ Play again",
    "game.placeholder": "Type an answer…",
    "game.skip": "Skip ↷",
    "game.giveup": "Give up",
    "game.descClick": "Click on the {n} countries one by one. 3 tries per country.",
    "game.descType": "{desc} {n} answers, {time} to play.",
    "game.already": "Already found!",
    "game.clickOn": "Click on: <b>{name}</b>",
    "game.smallDot": "(small country: a dot)",
    "game.wasIt": "✘ That was {clicked}. {target} is flashing red.",
    "game.thatIs": "✘ That's {clicked}. {n} more tr(ies).",
    "game.flagAlt": "Flag to guess",
    "legend.1": "1st try", "legend.2": "2nd try", "legend.3": "3rd try", "legend.miss": "Missed",
    "legend.help": "Scroll / pinch to zoom, drag to move.",
    "duel.bannerAccept": "⚔️ Duel: you are taking up {name}'s challenge",
    "duel.bannerSend": "⚔️ Duel: your score will be sent to {name}",

    "map.aria": "World map",
    "map.zin": "Zoom in", "map.zout": "Zoom out", "map.reset": "Reset view",
    "map.loading": "Loading the map…",
    "map.error": "Couldn't load the map (internet connection?).",

    "rk.title": "🏆 Leaderboard",
    "rk.sub": "The best GéoQuiz players.",
    "rk.global": "Overall",
    "rk.quiz": "By quiz",
    "rk.subGlobal": "Points = sum of your best percentages across the 28 quizzes (max 2800).",
    "rk.subQuiz": "{quiz}: best score, then best time.",
    "rk.notRanked": "You're not on the leaderboard yet.",
    "rk.loading": "Loading…",
    "rk.emptyGlobal": "Nobody is ranked yet. Be the first!",
    "rk.emptyQuiz": "Nobody has played this quiz yet. Be the first!",
    "rk.rank": "Rank", "rk.player": "Player", "rk.points": "Points", "rk.quizzes": "Quizzes",
    "rk.score": "Score", "rk.time": "Time",
    "rk.you": "You're <b>{rank}</b> out of {n}, {name}!",

    "ro.join": "Pick a username",
    "ro.joinTail": " to appear on the leaderboard.",
    "ro.sending": "Sending to the leaderboard…",
    "ro.rank": "Rank on this quiz: <b>#{rank}</b> out of {n}",
    "ro.saved": "Score saved.",

    "du.title": "⚔️ Duels",
    "du.desc": "Challenge a player: you play first, then they play the same quiz. Best score wins (on a tie, the fastest).",
    "du.new": "New challenge",
    "du.opponent": "Opponent",
    "du.opponentPh": "Player's username",
    "du.quiz": "Quiz",
    "du.region": "Region",
    "du.go": "⚔️ Play and challenge",
    "du.todo": "🔥 Your turn",
    "du.wait": "⏳ Waiting for opponent",
    "du.done": "📜 Finished duels",
    "du.login": "You need a username to challenge someone.",
    "du.loading": "Loading…",
    "du.wins": "Wins", "du.draws": "Draws", "du.losses": "Losses",
    "du.win": "Win", "du.loss": "Loss", "du.draw": "Draw",
    "du.noTodo": "No challenges received yet.",
    "du.noWait": "No pending challenges.",
    "du.noDone": "No finished duels.",
    "du.challenges": "{name} challenges you!",
    "du.decline": "Decline",
    "du.accept": "Accept challenge",
    "du.confirmDecline": "Decline {name}'s challenge?",
    "du.theirTurn": "their turn",
    "du.declined": "Declined",
    "du.needName": "Enter your opponent's username.",
    "du.sending": "Sending the duel…",
    "du.vs": " ({a} vs {b}{times})",
    "du.vsTime": ", {a} vs {b}",
    "du.resWin": "⚔️ <b>Win</b> against {name}!{vs}",
    "du.resDraw": "⚔️ <b>Perfect tie</b> with {name}!{vs}",
    "du.resLoss": "⚔️ <b>Loss</b> against {name}…{vs}",
    "du.titleWin": "Duel won! 🏆",
    "du.titleDraw": "It's a tie!",
    "du.titleLoss": "Duel lost",
    "du.sent": "⚔️ Challenge sent to <b>{name}</b>! The result will appear in the Duels tab.",

    "ps.choose": "Pick your username",
    "ps.change": "Change username",
    "ps.desc": "It will appear on the leaderboard. This browser will remember it: no password needed.",
    "ps.placeholder": "Your username",
    "ps.later": "Later",
    "ps.ok": "Let's go",

    "res.perfect": "Perfect! 🎉", "res.excellent": "Excellent!", "res.good": "Well done!",
    "res.timeUp": "Time's up!", "res.done": "Finished!", "res.over": "Game over",
    "res.detail": "{sc} / {total} {what} in {time}",
    "res.firstTry": "on the first try", "res.found": "found",
    "res.record": " · best: {s} / {t}",
    "res.badge": "🏆 New record",
    "res.see": "See answers",
    "res.replay": "↻ Play again",
    "res.other": "Other quizzes",
    "res.ranking": "🏆 Leaderboard",

    "footer": 'Map: Natural Earth via world-atlas · Flags: flagcdn.com · <a href="https://github.com/Triix2103/geoquiz" target="_blank" rel="noopener">Code on GitHub</a>',

    "err.pseudo_pris": "This username is already taken.",
    "err.pseudo_longueur": "Usernames must be 3 to 20 characters long.",
    "err.pseudo_caracteres": "Letters, digits, spaces, \".\", \"_\" and \"-\" only.",
    "err.adversaire_inconnu": "No player has this username.",
    "err.duel_soi_meme": "You can't challenge yourself!",
    "err.trop_de_duels": "You already have 30 pending challenges.",
    "err.duel_introuvable": "This duel no longer exists.",
    "err.duel_termine": "This duel is already finished.",
    "err.server": "The leaderboard server isn't responding.",
  },
};

let LANG = (() => {
  const saved = localStorage.getItem("geoquiz:lang");
  if (saved === "fr" || saved === "en") return saved;
  return (navigator.language || "fr").toLowerCase().startsWith("fr") ? "fr" : "en";
})();

function getLang() { return LANG; }

// t("clé", { variable: valeur })
function t(key, vars) {
  let s = I18N[LANG][key] ?? I18N.fr[key] ?? key;
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
  return s;
}

// Textes fixes de la page : data-i18n (texte), data-i18n-html, data-i18n-ph (placeholder), data-i18n-title
function applyStatic() {
  document.documentElement.lang = LANG;
  document.title = t("doc.title");
  document.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll("[data-i18n-html]").forEach((el) => { el.innerHTML = t(el.dataset.i18nHtml); });
  document.querySelectorAll("[data-i18n-ph]").forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });
  document.querySelectorAll("[data-i18n-title]").forEach((el) => { el.title = t(el.dataset.i18nTitle); });
  document.querySelectorAll("[data-i18n-aria]").forEach((el) => { el.setAttribute("aria-label", t(el.dataset.i18nAria)); });
  document.querySelectorAll(".lang-switch button").forEach((b) => {
    const on = b.dataset.lang === LANG;
    b.classList.toggle("active", on);
    b.setAttribute("aria-pressed", on);
  });
}

function setLang(lang) {
  if (lang === LANG) return;
  LANG = lang;
  localStorage.setItem("geoquiz:lang", lang);
  applyStatic();
  document.dispatchEvent(new CustomEvent("langchange"));
}
