/** Cartes déjà reçues par un joueur pendant la distribution (issue #40). */
export interface DealtCounts {
  readonly hand: number;
  readonly reserve: number;
}
