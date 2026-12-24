# LEGENDARY FIGHTERS 3 VS 3

Jeu de combat 3D en 3 contre 3 ou 1 contre 1, avec neuf combattants (Three.js). `index.html` est autonome : il contient le jeu, Three.js et les polices, et marche hors connexion.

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
| `ai.js` | alliés et ennemis |
| `arena.js`, `fx.js`, `audio.js` | décor, effets, bruitages |
| `loot.js` | coffres, pièces, skins or et pass de 50 cases : gains, chances et prix |
| `gfx.js` | mode léger pour les machines sans carte 3D |
| `main.js`, `ui.js`, `style.css`, `template.html` | match, caméra, contrôles, menus |
