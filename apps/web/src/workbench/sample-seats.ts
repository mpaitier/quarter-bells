// Mains d'exemple pour l'atelier : une partie à 2 (avec réserves) vue par
// ana, et la main d'un troisième joueur. Elles ne viennent d'aucune vraie
// distribution et disparaîtront avec l'atelier.

import type { OtherSeat, OwnSeat } from "@quarter-bells/protocol";
import { toCardId } from "@quarter-bells/rules";

export const SAMPLE_OWN_SEAT: OwnSeat = {
  player: "ana",
  hand: [
    { id: toCardId("sample-1"), family: "instant", value: 3 },
    { id: toCardId("sample-2"), family: "eternity", value: 11 },
    { id: toCardId("sample-3"), family: "instant", value: 8 },
    { id: toCardId("sample-4"), family: "eternity", value: 1 },
  ],
  reserve: [
    { id: toCardId("sample-5"), family: "eternity" },
    { id: toCardId("sample-6"), family: "instant" },
  ],
};

export const SAMPLE_OTHER_SEATS: readonly OtherSeat[] = [
  {
    player: "ben",
    hand: [
      { family: "instant" },
      { family: "instant" },
      { family: "eternity" },
    ],
    reserve: [{ family: "eternity" }, { family: "instant" }],
  },
  {
    player: "cleo",
    hand: [{ family: "eternity" }, { family: "eternity" }],
    reserve: [],
  },
];
