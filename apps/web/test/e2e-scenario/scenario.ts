// Scénario d'une épreuve réussie, joué par les tests de bout en bout
// (e2e/fixtures/*.json, issue #44) : la graine d'une partie locale, puis,
// tour par tour, qui pose quelle carte et sur quelle section.
//
// Le scénario est rejoué dans le moteur par winning-scenario.test.ts : si
// la distribution ou les règles changent, ce test unitaire échoue avec un
// message clair, avant que Playwright ne casse sans dire pourquoi.

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { applyGameAction, createGame, type Game } from "@quarter-bells/game";
import type { CardFamily, PlayerId } from "@quarter-bells/rules";

import { createLocalSetup } from "../../src/gateway/local/local-setup";

/** Une pose du scénario. */
export interface ScenarioTurn {
  readonly player: PlayerId;
  readonly card: { readonly family: CardFamily; readonly value: number };
  readonly section: number;
}

export interface Scenario {
  /** Pourquoi la pose gagne, et d'où elle vient. */
  readonly description: string;
  readonly clock: string;
  readonly seed: number;
  readonly playerCount: 2;
  readonly turnOrder: readonly PlayerId[];
  readonly turns: readonly ScenarioTurn[];
}

/** Fichier du scénario de l'épreuve réussie à 2 joueurs. */
export const SCENARIO_PATH = fileURLToPath(
  new URL("../../e2e/fixtures/ch01-clk0-2p.json", import.meta.url),
);

export function readScenario(): Scenario {
  return JSON.parse(readFileSync(SCENARIO_PATH, "utf8")) as Scenario;
}

/** Applique une action, ou échoue en disant pourquoi elle est refusée. */
export function play(
  game: Game,
  action: Parameters<typeof applyGameAction>[1],
): Game {
  const result = applyGameAction(game, action);
  if (!result.accepted) {
    throw new Error(
      `Action refusée : ${JSON.stringify(action)}\n${JSON.stringify(result.rejection)}`,
    );
  }
  return result.game;
}

/**
 * La partie locale du scénario, jusqu'au début de la Pose : la même
 * configuration que le mode local (createLocalSetup), annonce passée et
 * tout le monde prêt.
 */
export function startScenarioGame(
  seed: number,
  turnOrder: readonly PlayerId[],
): Game {
  const setup = createLocalSetup(2, seed, turnOrder);
  let game = play(createGame(setup), {
    type: "endAnnouncement",
    player: setup.host,
  });
  for (const player of setup.turnOrder) {
    game = play(game, { type: "setReady", player, ready: true });
  }
  return game;
}

/** Joue une pose du scénario : la carte est cherchée dans la main du joueur. */
export function playTurn(game: Game, turn: ScenarioTurn): Game {
  if (game.phase !== "placement") {
    throw new Error(`Pose hors de la Pose (phase ${game.phase})`);
  }
  const seat = game.trial.seats.find((s) => s.player === turn.player);
  const card = seat?.hand.find(
    (c) => c.family === turn.card.family && c.value === turn.card.value,
  );
  if (card === undefined) {
    throw new Error(
      `${turn.player} n'a pas ${turn.card.family} ${String(turn.card.value)} en main`,
    );
  }
  return play(game, {
    type: "placeCard",
    player: turn.player,
    cardId: card.id,
    sectionIndex: turn.section,
    faceUp: false,
  });
}
