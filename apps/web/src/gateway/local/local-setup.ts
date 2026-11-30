import type { GameSetup } from "@quarter-bells/game";
import {
  GAME_CLOCKS,
  type PlayerCount,
  type PlayerId,
} from "@quarter-bells/rules";

/** Noms des joueurs de la partie locale, dans l'ordre de passage. */
const LOCAL_PLAYERS = ["ana", "ben", "cleo", "dan"] as const;

/** Les joueurs d'une partie locale, avant le choix de l'ordre de passage. */
export function localPlayers(playerCount: PlayerCount): readonly PlayerId[] {
  return LOCAL_PLAYERS.slice(0, playerCount);
}

/**
 * Configuration d'une partie locale du J2 (roadmap.md, « Simplifications du
 * mode local ») : le chapitre 1, l'hôte est le premier de l'ordre de passage
 * (ADR 0015), bougies bonus au maximum par défaut.
 *
 * L'ordre de passage est choisi avant (ADR 0020). Sans ordre, les joueurs
 * jouent dans l'ordre de leurs noms.
 */
export function createLocalSetup(
  playerCount: PlayerCount,
  seed: number,
  turnOrder: readonly PlayerId[] = localPlayers(playerCount),
): GameSetup {
  const [host = LOCAL_PLAYERS[0]] = turnOrder;
  return {
    chapters: [
      {
        number: 1,
        clocks: GAME_CLOCKS.filter((clock) => clock.chapter === 1),
      },
    ],
    turnOrder,
    host,
    seed,
    candleSettings: { maxBonusCandles: 3 },
  };
}
