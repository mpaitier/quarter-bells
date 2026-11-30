# 0018 - Le nombre de cartes est une borne connue

- Statut : Accepté
- Date : 2026-11-30

## Contexte

Pendant la Pose, le moteur refuse une carte qui ferait dépasser une borne haute connue d'une section : plafond de 24, `maxSum`, maximum de `sumInRange` (F-JEU-21, [ADR 0009](0009-evaluer-une-pose-avant-de-l-accepter.md)). Une valeur n'est connue que si toutes les cartes de la section sont face visible.

`exactCardCount` n'était jugée qu'à la Résolution. En jouant l'issue #37, un joueur a pu poser une 3e carte devant une section qui en demande exactement 2, guidage activé. L'épreuve était perdue dès cette pose, sans que l'écran l'ait signalé : la carte ne pourra jamais être retirée.

Le nombre de cartes d'une section est toujours public. Une carte face cachée se compte, et sa famille se voit à son dos (vue d'un joueur, [ADR 0016](0016-evaluer-une-pose-depuis-la-vue-d-un-joueur.md)). Contrairement à une somme, la borne est connue en permanence.

## Options envisagées

### Signaler sans refuser, côté client seulement

L'écran calculerait lui-même le dépassement et marquerait la section comme risquée, sans changer le moteur. La règle de guidage serait alors écrite deux fois, dans le moteur pour les sommes et dans le client pour les nombres de cartes, et le serveur accepterait une pose que l'écran présente comme interdite.

### Traiter le nombre de cartes comme une borne haute connue

Le moteur refuse une carte qui dépasserait `count` (de la famille visée, si la règle en a une), comme pour une somme connue. La violation est la même qu'à la Résolution, avec le nombre qu'aurait la section. Le minimum attend toujours la Résolution : d'autres cartes peuvent venir.

## Décision

Le nombre de cartes d'`exactCardCount` est une borne haute connue. `evaluatePlacement` la vérifie, et `isKnownBoundViolation` la classe parmi les bornes connues : elle guide sans bloquer ([ADR 0011](0011-une-borne-connue-guide-sans-bloquer.md)). Si le joueur n'a aucune pose entièrement permise, il peut quand même la franchir, et l'épreuve échouera à la Résolution.

## Conséquences

- Le client n'a rien à ajouter : `listPlacementOptions` marque la section interdite, et le guidage après un refus s'applique tel quel.
- Une section qui doit rester sans carte d'une famille (`count` à 0) refuse la première carte de cette famille, posée face cachée ou non.
- Le blocage de l'ADR 0011 reste couvert : une pose imposée sur une section déjà complète cède, comme pour une somme.
- Seules des poses qui faisaient échouer l'épreuve à coup sûr sont désormais refusées. La run complète du chapitre 1 jouée par les tests de `packages/game` passe sans changement.
