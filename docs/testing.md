# Stratégie de tests

Ce document décrit ce qui est testé, comment, et avec quels outils. Il s'applique à tout le monorepo. Les outils sont choisis dans l'[ADR 0005](adr/0005-outillage-typescript.md).

## Principes

- **Un comportement, un test.** Un test vérifie une seule chose, et son nom dit laquelle.
- **Tester le comportement, pas l'implémentation.** Un test ne doit pas casser quand on réorganise le code sans changer ce qu'il fait.
- **Pas de hasard non maîtrisé.** Tout ce qui est aléatoire (mélange des cartes, identifiants) reçoit une graine ou un générateur injecté. Un test qui échoue une fois sur dix est un bug.
- **Pas d'horloge système dans la logique.** Les délais (inactivité, présence) dépendent d'une horloge injectée, que les tests contrôlent.
- **Les tests d'abord pour le moteur de règles.** Le catalogue des règles fournit déjà les cas à écrire.

## Niveaux de tests

La plupart des tests sont des tests unitaires, rapides et nombreux. Plus on monte dans les niveaux, moins il y a de tests, et plus chacun couvre de terrain.

| Niveau          | Cible                                                                                     | Outil                                          | Lancé                   |
| --------------- | ----------------------------------------------------------------------------------------- | ---------------------------------------------- | ----------------------- |
| Unitaire        | `packages/rules`, `packages/game`, `packages/protocol`, logique pure du serveur et du web | Vitest                                         | à chaque PR             |
| Propriétés      | invariants du moteur de règles                                                            | Vitest + fast-check                            | à chaque PR             |
| Intégration     | serveur réel, clients WebSocket de test                                                   | Vitest                                         | à chaque PR             |
| Composants      | composants de l'écran de jeu                                                              | Vitest + bibliothèque de test du framework web | à chaque PR             |
| De bout en bout | parcours complets dans de vrais navigateurs                                               | Playwright                                     | à chaque PR vers `main` |

### Tests unitaires du moteur de règles

C'est le cœur de la stratégie. Chaque type de règle du [catalogue](rule-catalog.md) a au moins un cas de réussite et un cas d'échec (exigence NF-QUA-01). Les règles de valeur ont en plus des cas pour la vérification pendant la Pose : bornes hautes dépassées avec des cartes toutes visibles, puis la même pose acceptée quand une carte est cachée.

Les cas sont écrits sous forme de données plutôt que de code. Un fichier JSON décrit l'entrée et le résultat attendu :

```json
{
  "description": "minCardCount échoue quand la section a des cartes mais moins que le minimum",
  "rule": { "kind": "minCardCount", "params": { "min": 3 } },
  "section": 1,
  "placements": [
    {
      "sectionIndex": 1,
      "card": { "family": "instant", "value": 2 },
      "faceUp": false
    },
    {
      "sectionIndex": 1,
      "card": { "family": "eternity", "value": 9 },
      "faceUp": true
    },
    {
      "sectionIndex": 3,
      "card": { "family": "instant", "value": 5 },
      "faceUp": false
    }
  ],
  "expected": [
    {
      "kind": "minCardCount",
      "params": { "min": 3 },
      "section": 1,
      "cardCount": 2
    }
  ]
}
```

`expected` est la liste des violations attendues, avec la règle, la section et la valeur observée. Une liste vide signifie que la règle est respectée. Les règles de section indiquent la section vérifiée dans `section` ; les règles d'horloge indiquent la section de départ du parcours dans `startSection`, et leurs violations sont attendues dans l'ordre du parcours.

La pose décrit tout le cadran, pas seulement la section vérifiée : un cas peut ainsi vérifier qu'une règle de section ignore les cartes posées ailleurs.

Les évaluations pendant la Pose (contraintes de pose et bornes hautes connues) ont une troisième forme de cas. `placements` y décrit la pose déjà faite, dans l'ordre des poses, et `candidate` la pose proposée, dont le rang est la longueur de `placements`. `section` est la section qui porte la règle, et `expected` liste les violations qui accompagneraient le refus : une liste vide signifie que la pose est acceptée. Pour une règle qui s'évalue aux deux moments, comme `maxSum`, la présence de `candidate` désigne l'évaluation pendant la Pose, et le nom du fichier commence par `at-placement-`.

Un seul test Vitest (`test/rule-cases.test.ts`) parcourt tous les fichiers du dossier, valide chacun avec le schéma de `test/support/rule-case.ts`, puis vérifie le résultat. Un fichier mal écrit fait échouer le test au lieu d'être ignoré. Ce format a deux avantages : ajouter un cas ne demande pas de code, et le même jeu de cas pourra valider une future version Dart du moteur (voir l'ADR 0003).

Ce que le format JSON ne peut pas exprimer (une section de départ hors de l'horloge, par exemple, que le schéma de cas refuserait) se teste dans un fichier `.test.ts` classique.

Les épreuves complètes, de la distribution à la résolution, sont testées de la même façon : une horloge, une graine, une suite de poses, un résultat attendu. Chaque fichier de `test/trials/` nomme une horloge de `test/fixtures/clocks/`, la configuration de l'épreuve (ordre de passage, section de départ, graine, bougies) et les poses tentées. Une carte y est désignée par sa famille et sa valeur, puisque son identifiant est tiré au hasard à la distribution. Une pose qui porte `rejected` doit être refusée pour cette raison ; les autres doivent être acceptées. `expected` décrit l'épreuve résolue : phase, bougies bonus après l'épreuve, sections dans l'ordre de révélation et violations. Le lanceur (`test/trial-cases.test.ts`) valide chaque fichier avec le schéma de `test/support/trial-case.ts`.

Les résultats attendus ne sont pas recopiés du moteur, ce qui ne prouverait rien : ils sont calculés à part (à la main, ou par un script indépendant), puis comparés à ce que produit le moteur.

Dans `packages/game`, une partie entière se rejoue de la même façon (`test/chapter-01-run.test.ts`) : une graine de partie, l'ordre de passage, puis pour chaque épreuve l'horloge annoncée, les bougies bonus du groupe, les poses, l'issue attendue et la décision de l'hôte. La fixture (`test/runs/chapter-01.ts`) est écrite en TypeScript plutôt qu'en JSON : son type la vérifie à la compilation, et le paquet n'a pas à dépendre de TypeBox. Les mains dépendent de la graine, donc les poses ne valent que pour celle-ci. Elles ont été trouvées par une recherche hors du dépôt, puis vérifiées à la main règle par règle : chaque épreuve en donne la justification dans sa description. Si la distribution ou la dérivation des graines change, le test nomme la première carte absente de la main du joueur, et les poses sont à refaire.

### Tests de propriétés

Certains comportements se vérifient mieux par des invariants que par des exemples. La bibliothèque fast-check génère des centaines d'entrées au hasard et vérifie que la propriété tient toujours. En cas d'échec, elle réduit l'entrée au plus petit contre-exemple.

Un test de propriétés complète les tests d'exemple sans les remplacer : il vérifie que le résultat ne change pas quand on fait varier l'entrée, jamais que le résultat est le bon.

Les propriétés s'écrivent avec `it.prop` de [`@fast-check/vitest`](https://github.com/dubzzz/fast-check/tree/main/packages/vitest), qui intègre fast-check à Vitest. Chaque propriété est vérifiée sur 100 entrées par défaut. Une propriété qui cherche une suite de coups rare peut en demander plus (`{ numRuns: 1000 }`), en le justifiant dans un commentaire.

```ts
import { fc, it } from "@fast-check/vitest";

it.prop([fc.integer({ min: 0, max: 5 })])(
  "starts at the given section",
  (start) => {
    expect(clockwiseOrder(start)[0]).toBe(start);
  },
);
```

Les entrées changent à chaque exécution, mais le hasard reste maîtrisé : en cas d'échec, Vitest affiche la graine dans le nom du test, et fast-check le contre-exemple réduit ainsi que la ligne qui permet de le rejouer :

```
Error: Property failed after 14 tests
{ seed: -1155677064, path: "13", endOnFailure: true }
Counterexample: [4]
```

Pour rejouer exactement cet échec, passer cet objet en second argument de `it.prop`, le temps de corriger. Il ne doit jamais être commité : une graine fixe ferait vérifier toujours les mêmes entrées.

```ts
it.prop([fc.integer({ min: 0, max: 5 })], { seed: -1155677064, path: "13", endOnFailure: true })(…)
```

Les générateurs propres au domaine (graines, nombre de joueurs, poses, horloges) sont regroupés dans `packages/rules/test/support/arbitraries.ts`. Le générateur d'horloges tire des règles du catalogue avec des paramètres jouables, du même ordre que ceux des horloges du jeu, puis ne garde que les horloges que `parseClock` accepte. Une propriété vaut ainsi pour toute horloge jouable, pas seulement pour celles du jeu, et un contre-exemple ressemble à une vraie partie. Si une horloge acceptée casse une propriété, c'est la validation ou le moteur qu'il faut corriger.

Propriétés à vérifier :

- une distribution donne exactement 12 cartes, sans doublon, réparties selon le nombre de joueurs ;
- une même graine donne toujours la même distribution ;
- la somme d'une section est la somme de ses cartes, quel que soit l'ordre de pose ;
- une pose refusée ne modifie pas l'état ;
- une épreuve jouée jusqu'au bout, avec des poses choisies au hasard parmi celles que le moteur accepte, se termine toujours par une réussite ou un échec : le joueur dont c'est le tour a toujours au moins une pose permise ;
- la vue d'un joueur ne contient jamais la valeur d'une carte face cachée posée par un autre.

Les propriétés du moteur sont dans les fichiers de test de chaque module (distribution, Résolution), et celles du déroulement d'une épreuve dans `test/trial/trial-properties.test.ts`. La propriété sur la vue d'un joueur est dans `packages/protocol/test/player-view-properties.test.ts` : changer toutes les valeurs cachées dans l'état complet ne change pas la vue ([ADR 0017](adr/0017-brancher-l-ecran-sur-une-passerelle-de-jeu.md)).

### Tests du format des horloges

- Chaque fichier d'horloge du jeu est validé par le JSON Schema.
- Des horloges invalides écrites exprès (deux sections de départ, 5 sections, règle inconnue, paramètres manquants) sont rejetées.
- Chaque chapitre contient exactement 4 horloges, avec des `uid` uniques dans tout le jeu.
- Chaque horloge du jeu a une pose gagnante connue dans `test/clock-solutions/`, au même chemin que l'horloge. `test/clocks/clock-solutions.test.ts` la rejoue comme une épreuve : chaque carte doit être acceptée pendant la Pose, puis la pose complète doit réussir à la Résolution. La pose utilise toutes les cartes distribuées, chacune une seule fois, toutes face cachée : la réussite ne dépend ainsi ni du nombre de joueurs ni des bougies disponibles. Comme pour les autres cas, la pose est construite à la main, pas recopiée du moteur.

### Tests d'intégration du serveur

Le serveur est démarré dans le processus de test, sur un port libre. Des clients WebSocket de test jouent des scénarios complets : créer une salle, la rejoindre, jouer une épreuve, se déconnecter puis revenir.

Le test le plus important vérifie l'exigence NF-SEC-01 : il enregistre tous les messages reçus par chaque joueur pendant une partie, puis cherche dans ceux du joueur A la valeur de chaque carte que A ne devait pas connaître. Ce test est un critère de sortie du jalon J3.

Autres scénarios obligatoires :

- une commande envoyée deux fois n'a qu'un effet (NF-REL-02) ;
- un joueur reconnecté retrouve exactement l'état de la partie (NF-REL-01) ;
- une commande réservée à l'hôte est refusée pour les autres ;
- une commande invalide dans la phase en cours est refusée sans changer l'état.

### Tests de bout en bout

Playwright ouvre plusieurs contextes de navigateur, un par joueur, et joue une épreuve entière à travers l'interface. Ces tests sont lents et fragiles par nature : ils couvrent uniquement les parcours principaux, jamais les cas limites, qui sont testés plus bas.

Parcours couverts au J2, en mode local (issue #44) :

- réussir une épreuve à 2 joueurs, avec une graine fixée par l'adresse et les poses gagnantes de `packages/rules/test/clock-solutions` remises dans l'ordre des tours (`apps/web/e2e/fixtures/`) ;
- échouer une épreuve et voir la bougie bonus apparaître ;
- voir une pose refusée, puis le guidage, puis poser librement sans guidage.

Le scénario de l'épreuve réussie est rejoué dans le moteur par un test Vitest (`apps/web/test/e2e-scenario/`) : si la distribution ou les règles changent, ce test échoue avant Playwright, avec un message clair.

Parcours prévus au J3 :

- créer une salle, la rejoindre à 2, jouer et réussir une épreuve ;
- un joueur se déconnecte pendant son tour, la partie se met en pause, il revient.

## Organisation des fichiers

```
packages/rules/
  src/
    cards/
      deal.ts
  test/
    tsconfig.json           types Node, réservés aux tests
    cards/
      deal.test.ts          réplique src/cards/deal.ts
    cases/                  cas de règles en JSON
      minCardCount/
        fails-below-minimum.json
    trials/                 épreuves complètes en JSON
      two-players-success.json
    support/                schémas et utilitaires des tests
      rule-case.ts
      trial-case.ts
    rule-cases.test.ts      lanceur des cas JSON
    trial-cases.test.ts     lanceur des épreuves complètes
    properties/             tests de propriétés
apps/server/
  test/
    integration/
apps/web/
  e2e/                      tests Playwright
```

Les tests unitaires se placent dans un dossier `test/` dédié, qui réplique l'arborescence de `src/`, avec le suffixe `.test.ts`. Les autres tests vont dans un dossier `test/` ou `e2e/` propre à chaque paquet.

Dans `packages/rules`, le code de `src/` est vérifié sans aucun type global : il ne peut pas dépendre de Node (NF-QUA-04). Les tests, qui tournent sous Vitest et lisent des fichiers, ont leur propre `test/tsconfig.json` avec les types Node.

## Nommage

Le nom d'un test est écrit en anglais et se lit comme une phrase qui décrit le comportement. Les commentaires restent en français.

```ts
describe("sumInRange", () => {
  it("fails when the sum exceeds the maximum", () => {
    /* ... */
  });
  it("rejects during placement a card that exceeds the maximum when all cards are visible", () => {
    /* ... */
  });
});
```

Un fichier de test sépare ce qui se vérifie à la compilation (`expectTypeOf`, `@ts-expect-error`) de ce qui se vérifie à l'exécution, dans deux blocs `describe` distincts. Les tests d'échec partent d'un objet valide qu'ils modifient sur un seul point, pour que l'échec n'ait qu'une cause possible.

## Couverture

| Paquet              | Seuil minimum de couverture des lignes |
| ------------------- | -------------------------------------- |
| `packages/rules`    | 95 %                                   |
| `packages/game`     | 95 %                                   |
| `packages/protocol` | 90 %                                   |
| `apps/server`       | 80 %                                   |
| `apps/web`          | pas de seuil                           |

La couverture est un indicateur, pas un objectif. Un code couvert à 100 % par des tests sans assertion utile ne prouve rien. Ces seuils servent à repérer le code oublié, et la CI échoue s'ils ne sont pas atteints. Une branche impossible à atteindre, présente seulement pour satisfaire le compilateur, ne doit pas exister. Le cas le plus courant est un index de tableau que le code sait valide, mais que `noUncheckedIndexedAccess` type « peut-être `undefined` » : dans `packages/rules`, il passe par `requireAt` (`src/arrays/require-at.ts`), qui lève une `RangeError` et qui est testé une fois pour toutes. Si une branche impossible reste inévitable, un commentaire explique pourquoi elle ne peut pas se produire.

## Intégration continue

À chaque pull request, la CI lance dans l'ordre :

1. installation des dépendances avec le fichier de verrouillage ;
2. vérification du formatage ;
3. lint ;
4. vérification des types ;
5. tests unitaires, de propriétés et d'intégration, avec la couverture ;
6. tests de bout en bout, à partir du jalon J2 ;
7. déploiement sur Cloudflare Pages, si toutes les étapes précédentes sont passées : prévisualisation pour une PR, production pour `main` ;
8. mesure du premier affichage sur le site déployé.

Une étape en échec bloque la fusion (exigence NF-QUA-02). Seuls les paquets touchés par la PR, et ceux qui en dépendent, sont testés.

Les tests de bout en bout visent le build de production servi par `vite preview`, avec les mêmes en-têtes HTTP que Cloudflare Pages (`apps/web/pages-headers.ts`). Un script ou un style bloqué par la politique de sécurité écrit une erreur dans la console, et le test de fumée échoue.

Les PR ouvertes depuis un fork et celles de Dependabot n'ont pas accès aux secrets : le déploiement et la mesure ne tournent pas pour elles.

## Performance du premier affichage

NF-PERF-02 demande un premier affichage en moins de 3 secondes sur une connexion 4G. Après chaque déploiement, Lighthouse CI mesure le site réellement servi par Cloudflare, avec le profil mobile de Lighthouse : réseau 4G lent (150 ms d'aller-retour, 1,6 Mbit/s) et processeur 4 fois plus lent, simulés. Trois passages, la valeur médiane compte. La configuration est dans `apps/web/lighthouserc.json`, et le rapport complet est publié dans les artefacts du job.

| Métrique                                             | Seuil | Effet si dépassé        |
| ---------------------------------------------------- | ----- | ----------------------- |
| First Contentful Paint, premier élément affiché      | 3 s   | le job échoue           |
| Largest Contentful Paint, plus grand élément affiché | 3 s   | avertissement seulement |

Le premier affichage de l'exigence correspond au First Contentful Paint. Le Largest Contentful Paint est suivi en plus : c'est le moment où l'écran du jeu est vraiment là, et il est le premier à se dégrader quand le bundle grossit.

Mesure de référence, prise le 2026-12-01 sur le build servi en local par `vite preview` (Lighthouse 13.6, mêmes réglages) : First Contentful Paint 0,8 s, Largest Contentful Paint 2,4 s, score de performance 96. La première mesure sur Cloudflare remplacera ces valeurs.

Pour mesurer à la main, depuis un poste avec Chrome :

```powershell
pnpm dlx @lhci/cli@0.16.1 autorun --config=apps/web/lighthouserc.json --collect.url=https://quarter-bells.pages.dev
```

## Exécution des tests

Les scripts racine (`pnpm test`, `pnpm test:watch`, `pnpm test:coverage`) lancent Vitest avec `--pool=threads` : tous les fichiers de test tournent dans des threads d'un même processus Node. Par défaut, Vitest démarre un processus par fichier, et chacun recharge ses modules depuis le disque. Sous Windows, où la création d'un processus est lente et où l'antivirus analyse chaque fichier lu, la suite mettait plus de 80 secondes et les processus de `apps/web` (jsdom, React) dépassaient le délai de démarrage de 60 secondes de Vitest. Avec les threads, elle passe en quelques secondes, et sous Linux la durée ne change pas.

L'option est passée en ligne de commande parce qu'un réglage `pool` dans `vitest.config.ts` ne s'applique pas aux projets déclarés par `projects`. Lancer Vitest directement (`pnpm vitest`) contourne donc ce choix : passer par les scripts, en ajoutant les options à la suite, par exemple `pnpm test --project @quarter-bells/web`.

## Ce qui n'est pas testé

- Le rendu visuel exact (couleurs, positions au pixel près), vérifié à l'œil pendant le développement.
- Le temps d'animation.
- Les bibliothèques externes elles-mêmes.
