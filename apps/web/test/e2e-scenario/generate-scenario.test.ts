// @vitest-environment node
// Lecture et écriture de fichiers : sous jsdom, import.meta.url n'est pas
// une adresse de fichier.

// Générateur du scénario gagnant des tests de bout en bout (issue #44).
// Il ne tourne que sur demande, il prend environ une minute :
//
//   GENERATE_E2E_SCENARIO=1 pnpm --filter @quarter-bells/web exec vitest run test/e2e-scenario/generate-scenario.test.ts
//
// 1. Il cherche une graine dont la distribution à 2 joueurs donne
//    exactement les 12 cartes de la pose gagnante de ch01-clk0
//    (packages/rules/test/clock-solutions), qui prouve déjà que l'horloge
//    se réussit avec elles.
// 2. Il remet ces poses dans l'ordre des tours (ana, ben, ana…) : à chaque
//    tour, le joueur pose une carte de sa main que le moteur accepte, en
//    revenant en arrière si une suite bloque.
// 3. Il écrit le scénario dans e2e/fixtures/.

import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import type { Game } from "@quarter-bells/game";
import {
  MAX_SEED,
  applyTrialAction,
  createSeededRng,
  dealTrialCards,
  type PlayerId,
} from "@quarter-bells/rules";
import { describe, expect, it } from "vitest";

import {
  SCENARIO_PATH,
  playTurn,
  startScenarioGame,
  type Scenario,
  type ScenarioTurn,
} from "./scenario";

const TURN_ORDER: readonly PlayerId[] = ["ana", "ben"];
const SOLUTION_PATH = fileURLToPath(
  new URL(
    "../../../../packages/rules/test/clock-solutions/ch01/ch01-clk0.json",
    import.meta.url,
  ),
);

interface Solution {
  readonly description: string;
  readonly clock: string;
  readonly steps: readonly Omit<ScenarioTurn, "player">[];
}

const faceOf = (card: { family: string; value: number }) =>
  card.family + String(card.value);

/**
 * La graine de la première épreuve d'une partie. Copie de deriveTrialSeed
 * (packages/game), qui n'est pas exportée : si elle change, le scénario ne
 * se rejoue plus et winning-scenario.test.ts le signale.
 */
function firstTrialSeed(gameSeed: number): number {
  return Math.floor(createSeededRng(gameSeed).next() * (MAX_SEED + 1));
}

/** Première graine dont la distribution à 2 joueurs donne ces cartes. */
function findSeed(faces: ReadonlySet<string>): number {
  for (let seed = 0; seed <= MAX_SEED; seed += 1) {
    const lots = dealTrialCards(2, createSeededRng(firstTrialSeed(seed)));
    const dealt = lots.flatMap((lot) => [...lot.hand, ...lot.reserve]);
    if (dealt.every((card) => faces.has(faceOf(card)))) {
      return seed;
    }
  }
  throw new Error("Aucune graine ne distribue ces cartes");
}

/** Ordonne les poses tour par tour, par recherche en profondeur. */
function orderTurns(
  game: Game,
  sections: ReadonlyMap<string, number>,
  turns: readonly ScenarioTurn[],
): readonly ScenarioTurn[] | undefined {
  if (game.phase !== "placement") {
    return game.phase === "succeeded" ? turns : undefined;
  }
  const player = TURN_ORDER[turns.length % TURN_ORDER.length] ?? "";
  const seat = game.trial.seats.find((s) => s.player === player);
  for (const card of seat?.hand ?? []) {
    const section = sections.get(faceOf(card));
    if (section === undefined) {
      continue;
    }
    // Essai dans le moteur des règles, sans lever d'erreur sur un refus.
    const tried = applyTrialAction(game.trial, {
      type: "placeCard",
      player,
      cardId: card.id,
      sectionIndex: section,
      faceUp: false,
    });
    if (!tried.accepted) {
      continue;
    }
    const turn: ScenarioTurn = {
      player,
      card: { family: card.family, value: card.value },
      section,
    };
    const found = orderTurns(playTurn(game, turn), sections, [...turns, turn]);
    if (found !== undefined) {
      return found;
    }
  }
  return undefined;
}

describe.runIf(process.env.GENERATE_E2E_SCENARIO === "1")(
  "generate the winning scenario",
  () => {
    it("writes e2e/fixtures/ch01-clk0-2p.json", () => {
      const solution = JSON.parse(
        readFileSync(SOLUTION_PATH, "utf8"),
      ) as Solution;
      const sections = new Map(
        solution.steps.map((step) => [faceOf(step.card), step.section]),
      );
      const seed = findSeed(new Set(sections.keys()));
      const turns = orderTurns(
        startScenarioGame(seed, TURN_ORDER),
        sections,
        [],
      );
      expect(turns).toBeDefined();

      const scenario: Scenario = {
        description: `Pose gagnante de ${solution.clock} (packages/rules/test/clock-solutions), remise dans l'ordre des tours. ${solution.description}`,
        clock: solution.clock,
        seed,
        playerCount: 2,
        turnOrder: TURN_ORDER,
        turns: turns ?? [],
      };
      writeFileSync(SCENARIO_PATH, JSON.stringify(scenario, null, 2) + "\n");
    }, 600_000);
  },
);
