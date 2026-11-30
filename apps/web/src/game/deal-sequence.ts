// Ordre de la distribution (issue #40) : une carte à la fois, à chaque
// joueur à tour de rôle dans l'ordre de passage (j1, j2, j3, j1…), d'abord
// les mains, puis les réserves d'une partie à 2. Le premier de l'ordre
// reçoit la première carte (ADR 0010).

import type { PlayerId } from "@quarter-bells/rules";

import type { DealtCounts } from "../cards/deal-counts";

/** Ce que reçoit un joueur : le nombre de cartes de sa main et de sa réserve. */
export interface DealSeat {
  readonly player: PlayerId;
  readonly hand: number;
  readonly reserve: number;
}

/** Une carte distribuée : à qui, dans quelle pile, à quelle position. */
export interface DealtCard {
  readonly player: PlayerId;
  readonly pile: "hand" | "reserve";
  readonly position: number;
}

/** Les cartes dans l'ordre où elles quittent le paquet. */
export function dealSequence(seats: readonly DealSeat[]): readonly DealtCard[] {
  return (["hand", "reserve"] as const).flatMap((pile) => {
    const rounds = Math.max(0, ...seats.map((seat) => seat[pile]));
    return Array.from({ length: rounds }, (_round, position) =>
      seats
        .filter((seat) => position < seat[pile])
        .map((seat) => ({ player: seat.player, pile, position })),
    ).flat();
  });
}

/** Ce que chaque joueur a reçu une fois les `step` premières cartes données. */
export function dealtCounts(
  sequence: readonly DealtCard[],
  step: number,
): ReadonlyMap<PlayerId, DealtCounts> {
  const counts = new Map<PlayerId, DealtCounts>();
  for (const card of sequence.slice(0, step)) {
    const current = counts.get(card.player) ?? { hand: 0, reserve: 0 };
    counts.set(card.player, {
      ...current,
      [card.pile]: current[card.pile] + 1,
    });
  }
  return counts;
}
