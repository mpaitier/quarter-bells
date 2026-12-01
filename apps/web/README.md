# web

Client web, prioritaire. Affiche l'état reçu du serveur, envoie les intentions du joueur et joue les animations.

Ce client ne décide jamais du résultat d'une action : il peut prévisualiser une règle pour l'interface (lueur rouge sur une section interdite), mais seul le serveur valide.

## Dépendances autorisées

- `packages/protocol`
- `packages/rules`, pour ses fonctions pures appelées sur la vue (poses permises, bougies disponibles), jamais pour lire l'état complet d'une épreuve
- `packages/game`, uniquement dans l'adaptateur local `src/gateway/local/`

Aucune dépendance vers `apps/server` ni `apps/mobile`.

Un paquet s'importe uniquement par son API publique, `@quarter-bells/<paquet>`, qui correspond à son `index.ts`. ESLint refuse les sous-chemins (`@quarter-bells/rules/src/...`), les chemins relatifs vers un autre dossier du monorepo et les imports des autres applications.

## Horloge

`src/clock/clock-face.tsx` dessine une horloge à partir de sa définition, de la section de départ et des cartes posées (issue #35). Le composant ne reçoit que des données : il ne connaît ni la passerelle ni le moteur. Tout est dans un seul SVG (ADR 0012). Chaque section est un groupe nommé d'après son heure (« Section de 2 h »), et chaque icône de règle porte sa phrase complète en nom accessible et en texte au survol.

La géométrie (angles, positions des icônes et des cartes) est dans `src/clock/clock-geometry.ts`, en fonctions pures testées. Le repère est un viewBox de 120 × 120 unités.

En attendant l'écran de jeu, l'atelier (`src/workbench/`) affiche n'importe quelle horloge du jeu, avec une section de départ au choix et des cartes d'exemple : c'est là que se fait la vérification visuelle des 4 horloges du chapitre 1.

### Assets à dessiner

Les icônes, le cadran et l'aiguille actuels sont provisoires. Les dessins à la main les remplaceront dans `RuleIcon`, `FamilyGlyph` et `ClockFace`, avec une `<image>` à la même place et à la même taille. Les PNG ont un fond transparent et sont dessinés à 16 px par unité du viewBox. Ça couvre le double de la taille d'affichage sur un écran de 1080 px de haut, où l'horloge occupe 75 % de la hauteur.

| Asset              | Taille dans le viewBox                              | Toile du PNG              |
| ------------------ | --------------------------------------------------- | ------------------------- |
| Cadran             | cercle de 68 unités de diamètre, centré             | 1088 × 1088 px            |
| Aiguille           | 27 unités du centre à la pointe, dessinée vers 12 h | 64 × 432 px, pivot en bas |
| Icône de règle     | 10 × 6,5 unités                                     | 160 × 104 px              |
| Symbole de famille | 3,2 à 4 unités de côté                              | 64 × 64 px                |

Le cadran doit respecter la géométrie du code : section 0 centrée sur 12 h, séparations à ±30° autour de chaque centre, soit à 11 h, 1 h, 3 h, 5 h, 7 h et 9 h.

## Cartes et mains

`src/cards/` dessine les cartes (issue #36). `CardArt` est le dessin SVG d'une carte, partagé par l'horloge et les mains pour qu'une carte ait le même aspect partout : recto crème au contour de la famille, ou dos à la couleur de la famille. Instant est ambre avec un éclair, Éternité violet avec un infini. Le symbole suffit à distinguer les familles en niveaux de gris (NF-ACC-01).

`OwnHand` affiche la main du joueur, cartes face visible et sélectionnables au clavier, et sa réserve de dos en partie à 2. `OtherHand` affiche la main d'un autre joueur, de dos. Comme `ClockFace`, ces composants ne reçoivent que des données de la vue du joueur.

Les couleurs viennent de la palette de `packages/assets` (ADR 0013). `test/theme/palette.test.ts` vérifie que `styles.css` les reprend à l'identique et que les paires texte sur fond respectent le contraste AA (NF-ACC-03).

## Écran de jeu et partie locale

`src/game/game-screen.tsx` est l'écran de jeu : il ne connaît que la vue de son joueur et la passerelle (ADR 0017). Pendant la Pose, les autres joueurs sont assis autour de l'horloge, dans l'ordre de passage et dans le sens des aiguilles d'une montre : face à face à 2, tous les 120° à 3, tous les 90° à 4 (`table-seats.ts`). La table est une grille où l'horloge et chaque place ont leur case : une main ne recouvre jamais l'horloge ni les cartes posées, quelle que soit la taille de l'écran. Le joueur qui regarde est en bas, sa main sous la table. `PlacementScreen` gère la sélection d'une carte, le choix de la face et celui d'une section (issue #37). Le guidage (sections interdites et cartes valides) est calculé à partir de la vue dans `placement-guidance.ts`, avec `listPlacementOptions` du moteur. Les autres phases passent par `PhaseScreen`. Les étapes de l'épreuve sont toujours affichées en haut de l'écran (`PhaseSteps`, issue #40) ; la Distribution n'est pas une phase du moteur mais le début de la Pose : les cartes quittent un paquet posé sur le côté de la table, une à la fois, à chaque joueur à tour de rôle dans l'ordre de passage (`deal-sequence.ts`), et volent jusqu'à leur place (`cards/dealt-item.tsx`). L'annonce montre le chapitre puis l'horloge, et la Discussion le bouton « Prêt » et le statut de chaque joueur. La Résolution a son écran, `ResolutionScreen` (issue #41) : l'aiguille part de la section de départ et révèle les sections une par une dans le sens horaire, cartes retournées et somme affichée (✓ en vert si l'ordre est respecté, ✗ en rouge sinon). La section suivante n'est révélée que quand tous les joueurs sont prêts ([ADR 0021](../../docs/adr/0021-reveler-la-resolution-au-rythme-du-groupe.md)). `reveal.ts` choisit ce qui est visible à partir du rapport, sans rien recalculer. L'animation de chaque section peut être passée, et ne se joue pas si le système demande de réduire les mouvements. L'issue, la bougie bonus gagnée et, en cas d'échec, une phrase par règle non respectée (`failure-text.ts`) n'arrivent qu'à la fin. Vient alors la décision de l'hôte (`outcome.tsx`, issue #42) : horloge suivante après une réussite ; retenter ou mettre en suspens après un échec ; retenter, recommencer le chapitre ou arrêter après une run perdue. Les décisions sans retour passent par une confirmation (`ConfirmButton`), et les autres joueurs voient qui décide. En fin de chapitre, l'écran félicite le groupe et chacun se déclare prêt. En local, la fin du chapitre 1 ou l'arrêt de la partie mènent à l'écran de fin du mode local (`gateway/local/local-end-screen.tsx`), qui propose une nouvelle partie. Après un refus comme après un échec, `clock/violated-rules.ts` relie chaque violation à l'icône de sa règle pour la mettre en avant.

`src/local-play/` joue une partie locale du J2 : tous les joueurs à tour de rôle sur le même écran. `LocalGame` montre la vue du joueur dont c'est le tour, et celle de l'hôte le reste du temps. Hors de la Pose, le sélecteur « Écran de » de la barre d'outils choisit le joueur affiché, pour cliquer « Prêt » à sa place. Avant chaque tour de la Pose, `HandoffScreen` cache toute la table : le joueur suivant prend l'appareil et révèle sa main lui-même (issue #38). Ce mode n'existe pas au J3, où chaque joueur a son appareil : son code reste dans l'adaptateur local (`src/gateway/local/`), jamais dans l'écran de jeu. L'atelier reste accessible à l'adresse `#atelier`. L'adresse peut aussi fixer la graine et le nombre de joueurs de la première partie, `/?seed=42&players=2` (`local-params.ts`) : les tests de bout en bout jouent ainsi une distribution connue. Une valeur invalide est ignorée.

Avant la partie, `src/turn-order/` fait choisir l'ordre de passage rang par rang : on désigne un joueur ou on tire au hasard (F-JEU-05). Le choix se fait hors du moteur, qui reçoit un ordre complet ([ADR 0020](../../docs/adr/0020-fixer-l-ordre-de-passage-avant-la-partie.md)) ; le composant ne dépend pas du mode local, pour resservir dans la salle du J3.

Le menu de l'écran (`src/menu/game-menu.tsx`) est un bouton « burger » en haut à gauche, qui déplie un panneau sur toute la hauteur de l'écran. Il appartient à la page qui accueille l'écran de jeu : en local, il contient le nombre de joueurs, « Nouvelle partie » et les paramètres. Les réglages du joueur (pour l'instant, le guidage des poses) sont gardés dans le `localStorage` du navigateur par `src/settings/`. Si le stockage manque ou échoue, les réglages par défaut s'appliquent et le jeu continue.

### Bougies

`src/candles/` dessine les bougies du groupe (issue #39, F-JEU-09 et F-JEU-14). `candle-slots.ts` calcule les emplacements : bougies de base, bougies bonus, puis emplacements de bonus vides jusqu'au maximum de la salle. Les bougies se dépensent de gauche à droite, si bien qu'une bougie bonus gagnée s'ajoute à droite sans toucher aux bougies dépensées. `CandleTrack` les montre en haut à gauche de l'écran, pendant la Pose (base et bonus) et autour (bonus seuls, les bases ne sont connues qu'à la distribution). Pas de texte visible : une phrase sert de nom au groupe pour les lecteurs d'écran. Pendant la Pose, au tour du joueur, la prochaine bougie à dépenser est le bouton « Poser face visible » : un halo ambre clignote pour inviter à cliquer, et reste fixe une fois la bougie choisie. Après un échec, la bougie gagnée part du centre de l'écran en grand puis rejoint sa place, sauf si le système demande de réduire les mouvements (NF-ACC-02, `src/motion/`). Les tracés sont provisoires : les dessins de l'issue #56 les remplaceront dans `CandleIcon`.

## Passerelle de jeu

L'écran ne parle à la partie que par le port `GameGateway` (`src/gateway/game-gateway.ts`, [ADR 0017](../../docs/adr/0017-brancher-l-ecran-sur-une-passerelle-de-jeu.md)) : il envoie des commandes et reçoit la vue de son joueur.

- Au J2, `createLocalGameSession(setup)` fait tourner la partie dans le navigateur. `gatewayFor(joueur)` donne la passerelle de chaque joueur.
- Au J3, un adaptateur WebSocket implémentera le même port.

Le composant racine choisit l'adaptateur et le passe à `GameGatewayProvider`. En dessous, les composants n'utilisent que les hooks de `src/gateway/use-game-gateway.ts` :

| Hook                             | Rôle                                              |
| -------------------------------- | ------------------------------------------------- |
| `usePlayerView()`                | la vue du joueur, `undefined` avant la première   |
| `useSendCommand()`               | envoie une commande ; la réponse arrive plus tard |
| `useCommandRejected(onRejected)` | appelé à chaque refus, pour guider le joueur      |

Une commande ne reçoit jamais de réponse pendant `send`, même en local. ESLint refuse `@quarter-bells/game` hors de `src/gateway/local/` et les types de l'état complet d'une épreuve (`Trial`, `Seat`...) dans tout le client.

## Déploiement

Le site est publié sur Cloudflare Pages par la CI ([ADR 0004](../../docs/adr/0004-hebergement.md)). Production : https://quarter-bells.pages.dev, mise à jour à chaque fusion dans `main`. Chaque PR a sa prévisualisation, dont le lien apparaît dans la PR.

Le build écrit `dist/_headers`, que Pages lit pour fixer les en-têtes HTTP. Les règles sont dans `pages-headers.ts` :

- une politique de sécurité du contenu stricte : scripts, styles, images et polices ne viennent que du site, rien en ligne, pas d'affichage dans un cadre d'un autre site ;
- un cache d'un an pour `assets/`, dont les noms contiennent une empreinte du contenu. `index.html` et les icônes gardent le réglage par défaut de Pages, revalidé à chaque visite, pour qu'une nouvelle version arrive dès la visite suivante.

`vite preview` sert les mêmes en-têtes : les tests de bout en bout tournent donc sous la politique de la production. Une ressource externe (police, image, script d'analyse) doit être ajoutée à la politique, sinon le navigateur la bloque et le test de fumée échoue. Le serveur de développement n'applique pas la politique, parce qu'il injecte ses propres scripts en ligne.

Aucune commande de déploiement n'est à lancer à la main. En cas d'urgence, le tableau de bord de Cloudflare Pages permet de remettre en ligne un déploiement précédent.

## Stack

React, TypeScript en mode `strict`, rendu de l'horloge en SVG et build par Vite ([ADR 0012](../../docs/adr/0012-framework-web-et-rendu-de-l-horloge.md)).

## Traductions

Aucun texte affiché n'est écrit en dur (NF-I18N-01). Les textes passent par react-intl ([ADR 0014](../../docs/adr/0014-bibliotheque-de-traduction.md)).

- Les messages vivent dans `src/i18n/messages/`, un fichier JSON par langue. Le catalogue français `fr.json` fait référence : ses clés sont les seuls identifiants acceptés par TypeScript.
- Un identifiant se nomme par écran puis par élément : `app.title`.
- Un message avec pluriel ou variable s'écrit en syntaxe ICU : `{count, plural, one {# carte} other {# cartes}}`.
- Dans un composant : `<FormattedMessage id="app.title" />`, ou `useIntl().formatMessage({ id: "app.title" })` pour un attribut comme `aria-label`.
- Dans un test : `renderWithTranslations(<Composant />)` à la place de `render`.

ESLint refuse le texte écrit en dur dans les composants de `src/` : texte entre deux balises, chaîne entre accolades, et attributs comme `aria-label`, `alt` ou `title`.

## Commandes

Depuis la racine du dépôt :

| Commande                                       | Rôle                                                                          |
| ---------------------------------------------- | ----------------------------------------------------------------------------- |
| `pnpm --filter web dev`                        | serveur de développement, rechargement à chaud                                |
| `pnpm --filter web build`                      | site statique dans `apps/web/dist/`                                           |
| `pnpm --filter web preview`                    | sert le contenu de `dist/` pour vérifier le build en local                    |
| `pnpm --filter web typecheck`                  | vérification des types                                                        |
| `pnpm test:watch --project @quarter-bells/web` | tests de composants de `test/`, en mode surveillance                          |
| `pnpm test:e2e`                                | tests Playwright sur le build de production, dans Chromium, Firefox et WebKit |

## Tests de bout en bout

Les tests Playwright sont dans `e2e/`, avec leur configuration. Ils visent le build de production, servi sur le port 4173 : la commande construit le site avant de lancer les navigateurs. Ils jouent le mode local : une épreuve réussie, une épreuve ratée, une pose refusée puis guidée. Les actions d'une partie sont dans `e2e/support/local-game.ts`, et tout se sélectionne par rôle et par nom accessible, jamais par classe CSS.

Avant le premier lancement, installer les navigateurs une fois par machine, puis à chaque mise à jour de `@playwright/test` :

```
pnpm --filter web exec playwright install chromium firefox webkit
```

Ils ne font pas partie de `pnpm check`, trop lents pour une vérification avant chaque commit. La CI les lance à chaque PR, dans un job séparé qui tourne en parallèle des autres vérifications, dans l'image officielle `mcr.microsoft.com/playwright`, qui contient déjà les navigateurs et leurs dépendances système. Le numéro de version de l'image doit rester identique à celui de `@playwright/test` : mettre à jour le paquet oblige à changer l'image dans `.github/workflows/ci.yml`, sinon le job échoue en indiquant l'image attendue.

Quand un test échoue en CI, le rapport HTML est publié comme artefact `playwright-report` du workflow. Il contient la trace (DOM, réseau, console) de chaque test en échec, dès la première tentative, à ouvrir avec `pnpm --filter web exec playwright show-trace <fichier>`. En local, la trace d'un échec est dans `test-results/`.

Les tests tournent avec les mouvements réduits (`reducedMotion: "reduce"`) : les animations sont couvertes par Vitest, elles ne feraient ici qu'allonger les tests et les rendre fragiles.
