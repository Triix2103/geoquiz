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
- `data.js` — les pays, alias acceptés et capitales (facile à modifier)

## Crédits

- Carte : [Natural Earth](https://www.naturalearthdata.com/) via [world-atlas](https://github.com/topojson/world-atlas), dessinée avec [D3](https://d3js.org/)
- Drapeaux : [flagcdn.com](https://flagcdn.com/)
