# 🌍 GéoQuiz

Quiz de géographie chronométrés, en français, 100 % statiques (HTML/CSS/JS) : idéal pour **GitHub Pages**.

## Modes de jeu

| Mode | Principe |
|------|----------|
| 🗺️ **Pays** | Tapez le nom de tous les pays d'une région ; ils se colorent sur la carte. |
| 🏛️ **Capitales** | Tapez les capitales ; le tableau se remplit. |
| 🏳️ **Drapeaux** | Une grille de drapeaux : nommez les pays. |
| 📍 **Localiser** | Un pays est demandé, cliquez dessus sur la carte (3 essais). |

Chaque mode existe pour le Monde (197 pays) et pour chaque continent.
Les réponses sont validées automatiquement, sans tenir compte des majuscules, des accents ni des tirets.
Les records sont gardés dans le navigateur (localStorage).

## Classement en ligne

Au premier passage, le visiteur choisit un pseudo (unique, 3 à 20 caractères). Son navigateur garde un jeton secret
dans le `localStorage` : il est reconnu automatiquement à chaque visite, sans mot de passe.
Chaque fin de partie envoie son meilleur score ; le bouton **🏆 Classement** affiche :

- le **classement général** : somme des meilleurs pourcentages sur les 28 quiz (max 2800 points) ;
- le **classement par quiz** : meilleur score, puis meilleur temps.

## Duels

L'onglet **⚔️ Duels** permet d'inviter un joueur par son pseudo sur n'importe quel quiz :
1. on envoie une **invitation** (on peut l'annuler tant qu'elle n'a pas de réponse) ;
2. l'adversaire la reçoit (pastille rouge sur l'onglet) et l'**accepte** ou la **refuse** ;
3. une fois acceptée, chacun joue le même quiz quand il veut.

Le meilleur score gagne, et à égalité, le plus rapide. Les scores restent cachés jusqu'à ce que les deux aient joué.
L'onglet affiche aussi le bilan victoires / nuls / défaites et l'historique des duels.

Les scores sont stockés dans une base [Supabase](https://supabase.com) (offre gratuite). Les tables ne sont pas
accessibles directement : tout passe par des fonctions SQL qui vérifient chaque envoi (voir `online.js`).
Changer de navigateur ou vider ses données de site fait perdre le pseudo associé.

## Français / English

Le sélecteur **FR | EN** en haut à droite traduit toute la page à la volée, noms des pays et des capitales compris,
même au milieu d'une partie. Le choix est mémorisé ; à la première visite, la langue du navigateur est utilisée.
Les réponses sont acceptées dans les deux langues (« Allemagne » comme « Germany », « Londres » comme « London »).

## Mettre en ligne sur GitHub Pages

1. Créez un dépôt sur GitHub (par ex. `geoquiz`).
2. Envoyez-y ces fichiers :
   ```powershell
   git init
   git add .
   git commit -m "GéoQuiz"
   git branch -M main
   git remote add origin https://github.com/VOTRE-PSEUDO/geoquiz.git
   git push -u origin main
   ```
3. Sur GitHub : **Settings → Pages → Build and deployment → Source : Deploy from a branch**, branche `main`, dossier `/ (root)`.
4. Après une minute, le jeu est en ligne sur `https://VOTRE-PSEUDO.github.io/geoquiz/`.

## Fichiers

- `index.html` — la page
- `style.css` — le style
- `app.js` — la logique du jeu
- `data.js` — les pays, alias acceptés et capitales, en français et en anglais (facile à modifier)
- `i18n.js` — les textes du site en français et en anglais
- `online.js` — pseudo et classement en ligne (Supabase)

## Crédits

- Carte : [Natural Earth](https://www.naturalearthdata.com/) via [world-atlas](https://github.com/topojson/world-atlas), dessinée avec [D3](https://d3js.org/)
- Drapeaux : [flagcdn.com](https://flagcdn.com/)
