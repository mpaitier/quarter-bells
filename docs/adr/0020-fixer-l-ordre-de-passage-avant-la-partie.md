# 0020 - Fixer l'ordre de passage avant la partie

- Statut : Accepté
- Date : 2026-11-30

## Contexte

Au début de la partie, le groupe fixe l'ordre de passage, rang par rang, en désignant un joueur ou en laissant le hasard choisir (F-JEU-05, game-rules.md). L'ordre reste le même pour toutes les épreuves.

Le moteur de partie reçoit cet ordre dans sa configuration (`GameSetup.turnOrder`, [ADR 0015](0015-enchainer-les-epreuves-dans-un-paquet-game.md)) et s'en sert dès sa création : le premier joueur de l'ordre est l'hôte au J2, et il reçoit la première carte. Le protocole prévoit déjà que l'ordre arrive avec `SessionStarted`, avant toute annonce d'horloge.

## Options envisagées

### Une phase du moteur

Une phase `choosingOrder` s'ajoute avant la première annonce, avec ses actions (désigner, tirer au hasard). La partie se crée alors sans ordre, et tous les champs qui en dépendent (hôte, premier joueur) deviennent optionnels jusqu'à la fin du choix. Le tirage au hasard doit passer par la graine de la partie pour rester déterministe.

### Une étape avant la création de la partie

Le choix se fait hors du moteur : au J2 sur l'écran du mode local, au J3 dans la salle, avant `SessionStarted`. Le moteur reçoit un ordre complet et ne change pas. L'écran de choix est un composant du client, indépendant du mode local, pour resservir au J3.

## Décision

L'ordre de passage se fixe avant la création de la partie, hors du moteur. Le composant `TurnOrderPicker` du client le construit rang par rang ; le mode local crée la partie une fois l'ordre complet.

## Conséquences

- Le moteur, le protocole et leurs tests ne changent pas : `GameSetup.turnOrder` reste un ordre complet.
- Le choix se fait avant la première annonce, et non après comme dans le déroulé de game-rules.md. Le groupe ne connaît donc pas encore la première horloge en choisissant l'ordre ; comme l'ordre vaut pour toute la partie, cela ne lui retire aucune information utile.
- Au J3, la salle devra synchroniser le choix entre les joueurs (qui désigne, qui tire) ; le tirage au hasard devra alors être fait par le serveur, pas par chaque client.
- Le tirage du mode local utilise `Math.random`, comme la graine de la partie locale : ce mode ne sert qu'au développement et aux tests.
