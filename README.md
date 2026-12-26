# Tarot

Un jeu de tarot à 3, 4 ou 5 joueurs : toi contre des robots, dans le navigateur.

**Jouer en ligne : https://fviret.github.io/tarot/**

**Jouer hors connexion (Windows, Mac, Linux) :** télécharge [Tarot.html](https://fviret.github.io/tarot/Tarot.html) (clic droit, « Enregistrer le lien sous »), puis double-clique dessus. Rien à installer.

## Ce que le jeu gère

- Petite, garde, garde sans, garde contre, chien et écart
- Roi appelé à 5, avec un partenaire secret jusqu'à ce que la carte soit jouée
- Excuse, petit au bout, petit sec, poignées, chelem annoncé ou non
- Trois niveaux de robots, qui ne voient jamais les cartes cachées
- Feuille de score, dernier pli, rappel des règles, partie sauvegardée dans le navigateur

## Modifier le jeu

| Fichier | Rôle |
|---|---|
| `rules.js` | Règles et décompte |
| `ai.js` | Robots : seuils d'enchères (`THRESHOLDS`), niveaux (`SAMPLES`) |
| `art.js` | Illustrations des atouts et de l'Excuse |
| `ui.js`, `style.css`, `index.html` | Écran de jeu |
| `Tarot.html` | Version en un seul fichier, générée par `npm run build` |

```bash
npm test
```

```bash
npm run build
```
