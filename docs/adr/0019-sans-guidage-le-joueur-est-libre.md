# 0019 - Sans guidage, le joueur est libre

- Statut : Accepté
- Date : 2026-11-30

## Contexte

Le moteur refuse une pose qui ferait dépasser une borne haute connue : plafond de 24, `maxSum`, maximum de `sumInRange`, nombre de cartes d'`exactCardCount` (F-JEU-21, [ADR 0018](0018-le-nombre-de-cartes-est-une-borne-connue.md)). Ce refus est une aide, que le jeu de plateau n'a pas : sur une vraie table, rien n'empêche de poser une carte qui fera échouer l'épreuve.

Depuis l'issue #37, le joueur peut désactiver le guidage des poses dans ses paramètres. L'écran ne signalait plus les sections interdites, mais le moteur les refusait toujours. Le joueur cliquait sur une section qui n'avait rien de marqué, et sa pose était refusée : sans guidage, il n'était pas plus libre, seulement moins informé.

## Options envisagées

### Une option de la partie, choisie par l'hôte

Les aides deviendraient une option de la salle, fixée au lancement, comme les bougies bonus (F-LOB-11). Tous les joueurs auraient alors les mêmes aides. Le réglage existe déjà par joueur dans les paramètres, et les salles n'arrivent qu'au J3.

### Un champ de la commande de pose

La commande `placeCard` dit si le joueur est guidé. Sans guidage, le moteur ne vérifie plus les bornes connues pour cette pose. Le réglage reste celui du joueur. Le serveur peut accepter ce champ tel quel : il ne fait que lever une aide, et ne permet rien que le jeu de plateau interdise.

## Décision

La commande `placeCard` porte `guided`, obligatoire. Sans guidage, l'action du moteur porte `ignoreKnownBounds` : une pose refusée seulement par des bornes connues est acceptée. Les contraintes de pose (`firstPlacements`) sont des règles de l'horloge, pas une aide : elles s'appliquent toujours.

## Conséquences

- Désactiver le guidage enlève à la fois le signalement à l'écran et le refus du moteur : ce que le joueur voit et ce que la partie accepte restent d'accord.
- Une borne franchie fera échouer l'épreuve à la Résolution, comme sur une vraie table.
- Chaque joueur garde son propre réglage. Si les salles du J3 ont besoin d'aides communes, une option de partie pourra s'ajouter et l'emporter sur le réglage du joueur.
