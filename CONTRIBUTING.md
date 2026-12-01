# Contribuer à Quarter Bells

## Branches

`main` est la seule branche longue, et c'est la production : chaque fusion y est publiée sur https://quarter-bells.pages.dev ([ADR 0022](docs/adr/0022-modele-de-branches.md)). On n'y pousse jamais directement : tout passe par une pull request, qui doit avoir passé la CI.

Chaque travail se fait sur une branche courte, créée depuis `main` et nommée selon le type de changement :

```
feat/pose-de-carte
fix/calcul-somme-section
docs/adr-choix-stack
```

Une branche ne vit que le temps d'une fonctionnalité. Elle est supprimée après la fusion.

## Messages de commit

Le projet suit la convention [Conventional Commits](https://www.conventionalcommits.org/fr/v1.0.0/).

```
<type>(<scope>): <description à l'impératif>
```

Types autorisés :

| Type       | Usage                                             |
| ---------- | ------------------------------------------------- |
| `feat`     | nouvelle fonctionnalité                           |
| `fix`      | correction de bug                                 |
| `docs`     | documentation uniquement                          |
| `refactor` | changement de code sans effet sur le comportement |
| `test`     | ajout ou correction de tests                      |
| `chore`    | maintenance, dépendances, configuration           |
| `ci`       | pipeline d'intégration continue                   |
| `style`    | formatage sans changement de logique              |
| `perf`     | amélioration de performance                       |

Le scope correspond au dossier concerné : `server`, `web`, `mobile`, `rules`, `protocol`, `assets`, `docs`. Il est facultatif quand le changement touche tout le repo.

Exemples :

```
feat(rules): ajouter la contrainte de nombre de cartes par section
fix(server): ignorer une commande reçue deux fois
docs(adr): consigner le choix du monorepo
```

Un changement incompatible avec les versions précédentes se signale par un `!` après le type (`feat(protocol)!: ...`) et une ligne `BREAKING CHANGE:` dans le corps du commit.

## Pull requests

- Le titre de la PR suit le même format qu'un commit.
- La PR est fusionnée en « squash and merge » : son titre devient le commit unique sur `main`.
- Le modèle de PR liste les vérifications à faire avant la fusion.
- La CI publie une prévisualisation de chaque PR. Son lien est dans la PR, sur le bouton « View deployment ». C'est là qu'on vérifie le rendu avant de fusionner.

## Décisions d'architecture

Toute décision structurante (choix de techno, de pattern, changement de protocole) fait l'objet d'un ADR dans `docs/adr/`, en partant de `docs/adr/template.md`.
