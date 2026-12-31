# PAPI ET SUN ROKU

Jeu de combat 3D en 3 contre 3 ou 1 contre 1, avec dix-huit combattants (Three.js). `index.html` est autonome : il contient le jeu, Three.js et les polices, et marche hors connexion.

## Lancer
- Double-clic sur `index.html`, ou `npm start` puis http://localhost:5180 (l'adresse pour téléphone s'affiche aussi).

## Modifier
Le code est dans `src/`. Après une modification : `npm install` (la première fois) puis `npm run build`.

| Fichier | Rôle |
|---|---|
| `roster.js` | combattants : vie, vitesse, dégâts, noms des coups, difficulté |
| `models.js` | modèles 3D construits en géométries |
| `anim.js` | gardes, coups, victoire, KO |
| `fighter.js` | physique, enchaînements, collisions, réactions |
| `powers.js` | projectiles et super attaques |
| `models2.js`, `powers2.js` | les cinq derniers combattants, leurs attaques et les nouvelles attaques suprêmes |
| `ai.js` | alliés et ennemis |
| `maps.js`, `arena.js` | les six maps (tirées au hasard), dont le temple |
| `fx.js`, `audio.js`, `music.js` | effets, bruitages, musiques originales |
| `skins.js` | skins de la boutique et du pass : couleurs, accessoires 3D, prix |
| `loot.js` | coffres, pièces, achats, trophées, codes et Pass Dragon de 100 cases (ligne gratuite et ligne Dragon) |
| `rank.js` | classement en ligne des vrais joueurs (il parle à une petite extension WordPress, gardée hors de ce dépôt) |
| `gfx.js` | mode léger pour les machines sans carte 3D |
| `main.js`, `ui.js`, `style.css`, `template.html` | match, caméra, contrôles, menus |
