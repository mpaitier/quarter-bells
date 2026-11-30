// Ordre de passage en cours de choix (F-JEU-05, ADR 0020) : les rangs se
// remplissent un par un, en désignant un joueur ou en tirant au hasard.
// Module pur : l'écran ne fait que l'afficher et lui transmettre les choix.

import type { PlayerId } from "@quarter-bells/rules";

export interface TurnOrderDraft {
  /** Tous les joueurs de la partie. */
  readonly players: readonly PlayerId[];
  /** Les rangs déjà attribués, du premier au dernier. */
  readonly order: readonly PlayerId[];
}

/** Un choix vierge : aucun rang attribué. */
export function startDraft(players: readonly PlayerId[]): TurnOrderDraft {
  return { players, order: [] };
}

/** Les joueurs qui n'ont pas encore de rang, dans l'ordre de la partie. */
export function remainingPlayers(draft: TurnOrderDraft): readonly PlayerId[] {
  return draft.players.filter((player) => !draft.order.includes(player));
}

/** Tous les rangs sont attribués : la partie peut commencer. */
export function isComplete(draft: TurnOrderDraft): boolean {
  return draft.order.length === draft.players.length;
}

/**
 * Attribue le rang suivant au joueur. Quand il ne reste qu'un joueur, il
 * prend le dernier rang tout seul : il n'y a plus rien à choisir. Un joueur
 * qui a déjà un rang, ou inconnu, ne change rien.
 */
export function assign(
  draft: TurnOrderDraft,
  player: PlayerId,
): TurnOrderDraft {
  if (!remainingPlayers(draft).includes(player)) {
    return draft;
  }
  const next = { ...draft, order: [...draft.order, player] };
  const left = remainingPlayers(next);
  return left.length === 1
    ? { ...next, order: [...next.order, ...left] }
    : next;
}

/**
 * Attribue le rang suivant à un joueur tiré au hasard parmi ceux qui
 * restent. `random` renvoie un nombre dans [0, 1[, comme Math.random : il
 * est injecté pour que les tests choisissent le tirage.
 */
export function drawRandom(
  draft: TurnOrderDraft,
  random: () => number,
): TurnOrderDraft {
  const left = remainingPlayers(draft);
  const drawn = left[Math.floor(random() * left.length)];
  return drawn === undefined ? draft : assign(draft, drawn);
}
