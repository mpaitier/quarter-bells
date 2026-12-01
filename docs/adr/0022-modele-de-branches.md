# 0022 - Modèle de branches

- Statut : Accepté
- Date : 2026-12-01

## Contexte

Le client web est publié sur Cloudflare Pages à partir de la CI (issue #45). Il faut décider quelle branche alimente la production, et si une branche d'intégration doit s'intercaler entre les branches de travail et la production.

Le projet a un seul développeur, des branches courtes fusionnées en « squash and merge » (CONTRIBUTING.md), et une CI qui bloque la fusion au moindre échec (NF-QUA-02). Il n'y a ni version numérotée à maintenir en parallèle, ni recette manuelle, ni client installé chez des utilisateurs : le site publié est la seule version en service.

## Options envisagées

### Git-flow : `main` pour la production, `develop` pour l'intégration

Les branches de travail partent de `develop` et y reviennent. Une branche `release/...` stabilise une version, puis fusionne dans `main`, qui part en production.

- Avantages : une version candidate peut être stabilisée pendant que le développement continue ; modèle connu.
- Inconvénients : deux branches longues à garder synchronisées, avec des fusions dans les deux sens. Le modèle sert à maintenir plusieurs versions publiées en même temps, ce qui n'arrivera pas ici. Sans recette entre `develop` et `main`, la branche d'intégration retarde la mise en production sans rien vérifier de plus que la CI. Son auteur lui-même recommande aujourd'hui un modèle plus simple pour les applications web livrées en continu ([note de 2020](https://nvie.com/posts/a-successful-git-branching-model/)).

### Développement sur le tronc (GitHub Flow)

Une seule branche longue, `main`. Chaque branche de travail part de `main`, y revient par une PR une fois la CI verte, puis est supprimée. Chaque fusion dans `main` part en production.

- Avantages : un seul état de référence, toujours celui qui est en ligne ; pas de fusion de synchronisation ; une erreur remonte dès la fusion qui l'a introduite, et la PR suivante peut la corriger.
- Inconvénients : tout ce qui est fusionné part en ligne. Une fonctionnalité inachevée ne peut donc pas être fusionnée telle quelle : il faut la découper, ou la cacher tant qu'elle n'est pas prête.

## Décision

Développement sur le tronc : `main` est la seule branche longue et correspond à la production. La relecture se fait avant la fusion, sur la prévisualisation que chaque PR publie sur Cloudflare Pages.

## Conséquences

- La CI fait office de recette : vérifications, tests unitaires et tests de bout en bout dans les trois navigateurs passent avant toute fusion, et la mise en production n'a lieu qu'après eux.
- Chaque PR a sa prévisualisation, à une adresse stable par branche. On y vérifie le rendu réel (en-têtes HTTP, cache, performances) avant de fusionner.
- Une fonctionnalité longue est découpée en PR qui laissent chacune le jeu utilisable. Si une partie visible doit attendre, elle reste derrière un réglage désactivé par défaut.
- Revenir en arrière consiste à annuler le commit fautif (`git revert`) dans une PR. En urgence, le tableau de bord de Cloudflare Pages permet de remettre en ligne un déploiement précédent en un clic, le temps que la correction passe la CI.
- Le modèle sera revu si une version doit un jour être maintenue en parallèle d'une autre, par exemple pour l'application mobile du J6, dont les versions publiées dans les stores restent installées chez les joueurs.
