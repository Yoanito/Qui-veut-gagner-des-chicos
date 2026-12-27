# Qui veut gagner des chicos ? 🎄

Application de quiz pour une soirée de Noël entre amis, à afficher sur une télé depuis un ordinateur portable.
L'application est un **assistant d'animateur** : les joueurs répondent sur des ardoises, l'animateur fait avancer le jeu
et coche qui a juste.

## Lancer l'application

Prérequis : [Node.js](https://nodejs.org) 20 ou plus récent.

```bash
npm install      # une seule fois (nécessite internet)
npm run dev      # lance l'application sur http://localhost:5173
```

Le navigateur s'ouvre tout seul. Branchez la télé, passez en plein écran avec **F** (ou F11) et c'est parti.
Une fois `npm install` fait, **aucune connexion internet n'est nécessaire** pendant la soirée.

> Les questions, joueurs et la partie en cours sont enregistrés dans le navigateur, liés à l'adresse
> `http://localhost:5173`. Utilisez toujours le même navigateur, et exportez vos questions/joueurs en JSON
> pour en garder une copie (ou pour les transférer sur un autre ordinateur).

Autres commandes : `npm test` (tests des règles de score), `npm run build` (version optimisée dans `dist/`,
servie avec `npm run preview`).

## Version autonome pour un autre PC (un seul fichier)

Pour jouer sur un PC Windows qui n'a ni Node.js ni VS Code :

```bash
npm run standalone
```

Cela crée un dossier `standalone/` contenant :
- `qui-veut-gagner-des-chicos.html` : **toute l'application dans un seul fichier**, qui s'ouvre par double-clic
  dans Edge ou Chrome, sans installation ni internet ;
- `LISEZ-MOI.txt` : la marche à suivre sur l'autre PC ;
- les JSON d'exemple (et le dossier `images/` si vous utilisez des images par chemin).

Copiez ce dossier sur une clé USB avec vos JSON de questions et de joueurs (exportés depuis votre PC). Sur l'autre PC :
double-clic sur le fichier HTML, puis « Importer un JSON » dans l'éditeur de questions et dans Joueurs & jokers.
La sauvegarde automatique et le bouton « Reprendre » fonctionnent aussi dans cette version (tant qu'on rouvre le même
fichier avec le même navigateur).

## Déroulé d'une partie

1. **Nouvelle partie** : choisir la suite de questions, cocher les joueurs présents (l'ordre de clic donne l'ordre de
   passage des jokers), créer un joueur imprévu sur place si besoin, choisir le nombre de jokers (3 par défaut).
2. Pour chaque question :
   - la question s'affiche, puis les propositions **A, B, C…** une à une (ou « Tout afficher ») ;
   - les joueurs écrivent sur leur ardoise, on les révèle ;
   - **Révéler la réponse** → la bonne proposition s'allume ;
   - **Correction** : cliquer sur chaque joueur qui a juste ;
   - **Jokers** : sélectionner les joueurs qui utilisent un joker (pas possible pendant un joker). Un 2e clic sur
     un joueur choisit son joker spécial s'il en a un, un 3e clic annule ;
   - les jokers s'enchaînent : annonce du joueur, sa question personnelle, réponse, puis **Joker réussi / raté** ;
   - **Résultats** de la question avec les points gagnés.
3. **Joker spécial** (optionnel, réglé dans la suite de questions) : à N questions de la fin (5 par défaut), un écran
   annonce que tout le monde reçoit un joker spécial sur un thème. Il se joue comme un joker classique (mêmes règles
   de points) mais sa question est tirée d'une réserve commune au thème, chaque joueur recevant une question différente.
4. **Classement final** avec podium (en cas d'égalité, l'application le signale : question subsidiaire à l'oral).

### Règles de points

| Réponse à la question | Joker      | Points gagnés            |
| --------------------- | ---------- | ------------------------ |
| Juste                 | aucun      | points de la question    |
| Faux                  | aucun      | 0                        |
| Faux                  | réussi     | points de la question    |
| Faux                  | raté       | 0                        |
| Juste                 | réussi     | **3 ×** points           |
| Juste                 | raté       | 0                        |

### Raccourcis clavier (pendant la partie)

| Touche                          | Action                                              |
| ------------------------------- | --------------------------------------------------- |
| Espace / Entrée / → / Page suiv | étape suivante (compatible télécommande de présentation) |
| Retour arrière / ← / Ctrl+Z     | annuler la dernière action                          |
| 1 … 9                           | cocher le joueur n° (correction ; choix des jokers : joker → joker spécial → aucun) |
| O / N                           | joker réussi / raté                                 |
| F                               | plein écran                                         |
| S                               | masquer / afficher les scores                       |

Le menu ☰ permet aussi de corriger un score à la main, de terminer la partie plus tôt ou de revenir à l'accueil.

### Sauvegarde automatique

Chaque action est enregistrée immédiatement. Après un plantage, une fermeture du navigateur ou un rafraîchissement,
l'accueil propose **Reprendre** exactement là où vous en étiez.

## Éditeurs

- **Éditeur de questions** : plusieurs suites de questions, chacune avec ses catégories (couleur, police, image de
  fond) et ses questions (énoncé, nombre de propositions libre, bonne réponse, valeur en points, image optionnelle).
  Bouton 👁 pour un aperçu tel qu'à la télé. Section **Joker spécial** : thème, à combien de questions de la fin il
  est distribué, nombre par joueur et réserve de questions du thème (prévoir au moins une question par joueur). **Exporter / Importer en JSON** pour sauvegarder ou modifier sur place.
- **Joueurs & jokers** : profils (nom, avatar, couleur) avec leurs questions joker personnelles, utilisées dans l'ordre
  (l'animateur peut en choisir une autre au moment du joker, ou faire le joker à l'oral). Export / import JSON.

Des fichiers d'exemple sont dans [`exemples/`](exemples/).

### Images

Deux possibilités :
- **Choisir…** : l'image est réduite et intégrée directement dans les données (et donc dans le JSON exporté) ;
- taper un chemin comme `images/sapin.jpg` pour une image placée dans le dossier `public/images/` (plus léger).

### Format des fichiers JSON

```jsonc
{
  "type": "qui-veut-gagner-des-chicos/questions",
  "version": 1,
  "title": "Quiz de Noël 2026",
  "categories": [
    { "id": "cine", "name": "Cinéma", "color": "#4cc9f0", "font": "Impact, sans-serif", "backgroundImage": "images/cinema.jpg" }
  ],
  "questions": [
    { "id": "q1", "categoryId": "cine", "text": "…", "choices": ["…", "…", "…"], "correctIndex": 0, "points": 2 }
  ],
  "specialJoker": {
    "enabled": true, "theme": "Harry Potter", "questionsBeforeEnd": 5, "count": 1,
    "questions": [{ "id": "s1", "text": "…", "choices": ["…", "…"], "correctIndex": 1 }]
  }
}
```

Les joueurs : `{ "type": "qui-veut-gagner-des-chicos/joueurs", "version": 1, "players": [{ "id", "name", "emoji", "color", "jokers": [{ "id", "text", "choices", "correctIndex" }] }] }`.

## Organisation du code

- `src/scoring.ts` — règle de points (testée dans `scoring.test.ts`)
- `src/game.ts` — machine à états de la partie (phases, jokers, annulation), testée dans `game.test.ts`
- `src/storage.ts` — sauvegarde (IndexedDB) et format JSON
- `src/screens/` — accueil, mise en place, éditeurs, écran de jeu
- `src/components/` — affichage plateau d'une question, formulaires

Les jokers possédés sont des « jetons » typés (`JokerToken.type` : `standard` ou `special`).

Stack : Vite + React + TypeScript, aucune dépendance en ligne à l'exécution.
