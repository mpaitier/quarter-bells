import type { GameSetup } from "@quarter-bells/game";
import { GAME_CLOCKS, type PlayerCount } from "@quarter-bells/rules";

/** Noms des joueurs de la partie locale, dans l'ordre de passage. */
const LOCAL_PLAYERS = ["ana", "ben", "cleo", "dan"] as const;

/**
 * Configuration d'une partie locale du J2 (roadmap.md, « Simplifications du
 * mode local ») : le chapitre 1, l'hôte est le premier joueur, bougies bonus
 * au maximum par défaut.
 */
export function createLocalSetup(
  playerCount: PlayerCount,
  seed: number,
): GameSetup {
  const turnOrder = LOCAL_PLAYERS.slice(0, playerCount);
  return {
    chapters: [
      {
        number: 1,
        clocks: GAME_CLOCKS.filter((clock) => clock.chapter === 1),
      },
    ],
    turnOrder,
    host: LOCAL_PLAYERS[0],
    seed,
    candleSettings: { maxBonusCandles: 3 },
  };
}
