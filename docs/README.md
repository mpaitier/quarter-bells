# Documentation

Point d'entrée de la documentation. À ouvrir en premier en revenant sur le projet.

## Comprendre le jeu

| Document                                | Contenu                                         | État      |
| --------------------------------------- | ----------------------------------------------- | --------- |
| [Règles du jeu](game-rules.md)          | Règles implémentées, choix de design            | brouillon |
| [Glossaire](glossary.md)                | Vocabulaire du domaine et noms dans le code     | brouillon |
| [Catalogue des règles](rule-catalog.md) | Types de règles que le moteur sait évaluer      | brouillon |
| [Format des horloges](clock-format.md)  | Données d'une horloge, disposition des sections | brouillon |

## Exigences et planning

| Document                       | Contenu                                        | État      |
| ------------------------------ | ---------------------------------------------- | --------- |
| [Exigences](requirements.md)   | Exigences fonctionnelles et non fonctionnelles | à jour    |
| [Feuille de route](roadmap.md) | Jalons et critères de sortie                   | brouillon |

## Conception

| Document                                            | Contenu                                        | État                      |
| --------------------------------------------------- | ---------------------------------------------- | ------------------------- |
| [Modèle du domaine](diagrams/domain-model.md)       | Entités et relations                           | brouillon                 |
| [Cycle de vie d'une partie](diagrams/game-state.md) | Machine à états de la partie                   | brouillon                 |
| [Cycle de vie d'une salle](diagrams/lobby-state.md) | Machine à états de la salle                    | brouillon                 |
| [Navigation](diagrams/navigation-flow.md)           | Parcours entre les écrans                      | à jour                    |
| [Protocole](protocol.md)                            | Commandes et événements                        | brouillon                 |
| Architecture C4                                     | Contexte et conteneurs                         | à faire, après l'ADR 0006 |
| [Stratégie de tests](testing.md)                    | Niveaux de tests, organisation, couverture, CI | à jour                    |
| Maquettes                                           | Écrans du jeu                                  | dans les issues du J2     |

## Décisions

| ADR                                                            | Titre                                      | Statut                     |
| -------------------------------------------------------------- | ------------------------------------------ | -------------------------- |
| [0001](adr/0001-enregistrer-les-decisions-d-architecture.md)   | Enregistrer les décisions d'architecture   | Accepté                    |
| [0002](adr/0002-organiser-le-code-en-monorepo.md)              | Organiser le code en monorepo              | Accepté, complété par 0015 |
| [0003](adr/0003-choix-de-la-stack.md)                          | Choix de la stack                          | Accepté                    |
| [0004](adr/0004-hebergement.md)                                | Hébergement                                | Accepté pour le client web |
| [0005](adr/0005-outillage-typescript.md)                       | Outillage TypeScript                       | Accepté                    |
| 0006                                                           | Authentification (e-mail et Google)        | à rédiger avant le J3      |
| 0007                                                           | Vocal et vidéo en WebRTC                   | à rédiger avant le J5      |
| [0008](adr/0008-validation-des-horloges.md)                    | Validation des horloges                    | Accepté                    |
| [0009](adr/0009-evaluer-une-pose-avant-de-l-accepter.md)       | Évaluer une pose avant de l'accepter       | Accepté, complété par 0016 |
| [0010](adr/0010-faire-jouer-une-epreuve-avec-un-reducer.md)    | Faire jouer une épreuve avec un reducer    | Accepté, complété par 0015 |
| [0011](adr/0011-une-borne-connue-guide-sans-bloquer.md)        | Une borne connue guide sans bloquer        | Accepté, complété par 0016 |
| [0012](adr/0012-framework-web-et-rendu-de-l-horloge.md)        | Framework web et rendu de l'horloge        | Accepté                    |
| [0013](adr/0013-logo-et-generation-des-icones.md)              | Logo et génération des icônes              | Accepté                    |
| [0014](adr/0014-bibliotheque-de-traduction.md)                 | Bibliothèque de traduction du client web   | Accepté                    |
| [0015](adr/0015-enchainer-les-epreuves-dans-un-paquet-game.md) | Enchaîner les épreuves dans un paquet game | Accepté                    |
| [0016](adr/0016-evaluer-une-pose-depuis-la-vue-d-un-joueur.md) | Évaluer une pose depuis la vue d'un joueur | Accepté                    |
| [0017](adr/0017-brancher-l-ecran-sur-une-passerelle-de-jeu.md) | Brancher l'écran sur une passerelle de jeu | Accepté                    |
| [0018](adr/0018-le-nombre-de-cartes-est-une-borne-connue.md)   | Le nombre de cartes est une borne connue   | Accepté                    |
| [0019](adr/0019-sans-guidage-le-joueur-est-libre.md)           | Sans guidage, le joueur est libre          | Accepté                    |
| [0020](adr/0020-fixer-l-ordre-de-passage-avant-la-partie.md)   | Fixer l'ordre de passage avant la partie   | Accepté                    |
| [0021](adr/0021-reveler-la-resolution-au-rythme-du-groupe.md)  | Révéler la Résolution au rythme du groupe  | Accepté                    |
| [0022](adr/0022-modele-de-branches.md)                         | Modèle de branches                         | Accepté                    |

Nouveau ADR : partir de [template.md](adr/template.md).

## États

- **à faire** : le document n'existe pas encore.
- **brouillon** : le document existe mais contient des questions ouvertes.
- **à jour** : le document reflète l'état du projet.
