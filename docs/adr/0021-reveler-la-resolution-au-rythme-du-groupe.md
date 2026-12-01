# 0021 - Révéler la Résolution au rythme du groupe

- Statut : Accepté
- Date : 2026-11-30

## Contexte

À la Résolution, l'aiguille parcourt les sections dans le sens horaire depuis la section de départ, les cartes se retournent et chaque somme s'affiche (F-JEU-12). Le protocole avait tranché : le rapport de Résolution part en un seul message, `TrialResolved`, et chaque client anime les sections à son rythme. Le serveur n'avait ni minuteur ni état intermédiaire.

En jouant, le groupe veut vivre la révélation ensemble : on commente une section, puis on passe à la suivante quand tout le monde est prêt, comme à la fin de la Discussion. Avec un rythme propre à chaque client, un joueur peut déjà connaître l'issue pendant que les autres découvrent la deuxième section.

Plus tard, l'hôte d'une salle pourra choisir qui fait avancer la révélation : tout le monde, l'hôte seul, ou un minuteur.

## Options envisagées

### Garder une animation propre à chaque client

Rien ne change côté moteur. Le groupe se synchronise à la voix, sans garantie : chacun peut passer l'animation et connaître l'issue avant les autres.

### Une progression partagée dans l'état de la partie

La partie résolue garde le nombre de sections révélées et les joueurs prêts à passer à la suivante. Le rapport de Résolution part toujours en entier et dès la dernière pose ; seule la progression avance par commandes. Les décisions de l'hôte attendent la fin de la révélation.

## Décision

La progression de la révélation fait partie de l'état de la partie. À la dernière pose, la section de départ est révélée. Ensuite, quand tous les joueurs sont prêts (`setReady`), la section suivante l'est, et les statuts « prêt » repartent de zéro. `continue`, `retry` et `restartChapter` sont refusés (`revealInProgress`) tant que les six sections ne sont pas révélées ; `stop` reste possible à tout moment.

## Conséquences

- Le rapport de Résolution reste envoyé en un seul message : le client anime chaque section à partir de lui, sans rien recalculer. Seul le nombre de sections révélées circule en plus.
- Un joueur qui se reconnecte reprend la révélation où en est le groupe.
- Le client a tout le rapport en main dès la dernière pose. Ce n'est pas une information secrète (toutes les cartes sont révélées à la fin), mais l'écran ne doit montrer ni l'issue ni les sections suivantes avant leur tour.
- Le mode de progression (tout le monde, l'hôte, un minuteur) deviendra une option de la salle au J3. Le minuteur demandera une horloge côté serveur, que cette décision n'introduit pas encore.
- Cette décision remplace celle de `protocol.md` sur la révélation, et la note de `game-state.md` qui faisait de la révélation une simple animation.
