// Vues réelles, produites par le moteur et la projection, pour les tests de
// l'écran de jeu. Les tests ont le droit d'importer le moteur ; l'écran, lui,
// ne voit que ces vues.

import {
  applyGameAction,
  createGame,
  type Game,
  type GameAction,
  type GameSetup,
} from "@quarter-bells/game";
import {
  projectPlayerView,
  type PlayerView,
  type ResolvedView,
} from "@quarter-bells/protocol";
import { parseClock, type Clock, type SectionRule } from "@quarter-bells/rules";

/** Horloge de test : règles données par section, rien d'autre. */
export function clockWithRules(
  rules: Partial<Record<number, readonly SectionRule[]>> = {},
  overrides: Partial<Clock> = {},
): Clock {
  return parseClock(
    {
      formatVersion: 1,
      uid: "web-game-test",
      chapter: 1,
      indexInChapter: 0,
      noMaxSum: false,
      startSectionMode: "fixed",
      defaultStartSection: 0,
      clockRules: [],
      sections: [0, 1, 2, 3, 4, 5].map((index) => ({
        index,
        rules: rules[index] ?? [],
      })),
      ...overrides,
    },
    "web-game-test",
  );
}

/** La première pose doit se faire devant la section 2 : partout ailleurs, refus. */
export const FIRST_PLACEMENT_ON_2 = clockWithRules({
  2: [{ kind: "firstPlacements", params: { placementIndexes: [0] } }],
});

export function setupFor(clock: Clock, playerCount = 2): GameSetup {
  const turnOrder = ["ana", "ben", "cleo", "dan"].slice(0, playerCount);
  return {
    chapters: [{ number: 1, clocks: [clock] }],
    turnOrder,
    host: "ana",
    seed: 11,
    candleSettings: { maxBonusCandles: 3 },
  };
}

export function play(game: Game, action: GameAction): Game {
  const result = applyGameAction(game, action);
  if (!result.accepted) {
    throw new Error(`Rejected: ${JSON.stringify(result.rejection)}`);
  }
  return result.game;
}

/** Une partie en Pose : annonce terminée, tous les joueurs prêts. */
export function placementGame(setup: GameSetup): Game {
  let game = play(createGame(setup), {
    type: "endAnnouncement",
    player: setup.host,
  });
  for (const player of setup.turnOrder) {
    game = play(game, { type: "setReady", player, ready: true });
  }
  return game;
}

/** La vue d'un joueur, dans la phase attendue. */
export function viewOf<P extends PlayerView["phase"]>(
  game: Game,
  player: string,
  phase: P,
): Extract<PlayerView, { phase: P }> {
  const view = projectPlayerView(game, player);
  if (view.phase !== phase) {
    throw new Error(`Expected ${phase}, got ${view.phase}`);
  }
  return view as Extract<PlayerView, { phase: P }>;
}

/** La vue d'un joueur après la Résolution, quelle qu'en soit l'issue. */
export function resolvedViewOf(game: Game, player: string): ResolvedView {
  const view = projectPlayerView(game, player);
  if (
    view.phase !== "succeeded" &&
    view.phase !== "failed" &&
    view.phase !== "runLost"
  ) {
    throw new Error(`Expected a resolved trial, got ${view.phase}`);
  }
  return view;
}

/**
 * Une épreuve jouée jusqu'au bout, toujours sur la section 0 : la section
 * de départ déborde, les cinq autres restent vides. Juste résolue, seule la
 * section de départ est révélée (ADR 0021).
 */
export function resolvedGame(setup: GameSetup): Game {
  let game = placementGame(setup);
  while (game.phase === "placement") {
    const player =
      game.setup.turnOrder[
        game.trial.placements.length % game.setup.turnOrder.length
      ] ?? "";
    const seat = game.trial.seats.find((s) => s.player === player);
    const card = seat?.hand[0];
    if (card === undefined) {
      throw new Error("No card");
    }
    game = play(game, {
      type: "placeCard",
      player,
      cardId: card.id,
      sectionIndex: 0,
      faceUp: false,
    });
  }
  return game;
}
