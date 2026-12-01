// @vitest-environment node
// Lecture et écriture de fichiers : sous jsdom, import.meta.url n'est pas
// une adresse de fichier.

// Garde-fou du scénario joué par Playwright (issue #44) : rejoué dans le
// moteur, il doit mener à une épreuve réussie.

import { describe, expect, it } from "vitest";

import { playTurn, readScenario, startScenarioGame } from "./scenario";

describe("winning scenario of the end-to-end tests", () => {
  const scenario = readScenario();

  it("is played in turn order, one card at a time", () => {
    scenario.turns.forEach((turn, index) => {
      expect(turn.player).toBe(
        scenario.turnOrder[index % scenario.turnOrder.length],
      );
    });
  });

  it("wins its trial when replayed in the engine", () => {
    let game = startScenarioGame(scenario.seed, scenario.turnOrder);
    for (const turn of scenario.turns) {
      game = playTurn(game, turn);
    }
    expect(game.phase).toBe("succeeded");
    if (game.phase === "succeeded") {
      expect(game.trial.clock.uid).toBe(scenario.clock);
    }
  });
});
