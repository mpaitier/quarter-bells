// Mains d'exemple pour l'atelier : une vraie distribution du moteur, avec
// une graine fixe, vue par le premier joueur. Le nombre de cartes suit donc
// les règles : 4 en main et 2 en réserve à 2 joueurs, 4 à 3 joueurs, 3 à 4.
// Disparaîtra avec l'atelier.

import type { OtherSeat, OwnSeat } from "@quarter-bells/protocol";
import {
  createSeededRng,
  dealTrialCards,
  type PlayerCount,
} from "@quarter-bells/rules";

/** Graine des mains d'exemple : la même distribution à chaque affichage. */
const SAMPLE_SEED = 2026;

const SAMPLE_PLAYERS = ["ana", "ben", "cleo", "dan"] as const;

/** Les sièges d'une table d'exemple, vus par ana. */
export interface SampleTable {
  readonly ownSeat: OwnSeat;
  readonly otherSeats: readonly OtherSeat[];
}

export function sampleTable(playerCount: PlayerCount): SampleTable {
  const [own, ...others] = dealTrialCards(
    playerCount,
    createSeededRng(SAMPLE_SEED),
  ).map((dealt, seat) => ({
    player: SAMPLE_PLAYERS[seat] ?? "ana",
    ...dealt,
  }));
  // dealTrialCards donne un lot par joueur, et il y a au moins 2 joueurs.
  const ownDealt = own ?? { player: "ana", hand: [], reserve: [] };

  return {
    ownSeat: {
      player: ownDealt.player,
      hand: ownDealt.hand,
      // Sa propre réserve : il ne connaît que les familles.
      reserve: ownDealt.reserve.map(({ id, family }) => ({ id, family })),
    },
    otherSeats: others.map((dealt) => ({
      player: dealt.player,
      hand: dealt.hand.map(({ family }) => ({ family })),
      reserve: dealt.reserve.map(({ family }) => ({ family })),
    })),
  };
}
