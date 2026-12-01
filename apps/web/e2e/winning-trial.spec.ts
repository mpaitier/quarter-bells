import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { expect, test } from "@playwright/test";

import {
  placeCard,
  revealAllSections,
  startPlacement,
} from "./support/local-game";

/** Le scénario rejoué dans le moteur par test/e2e-scenario (issue #44). */
interface Scenario {
  readonly seed: number;
  readonly playerCount: 2;
  readonly turnOrder: readonly string[];
  readonly turns: readonly {
    readonly player: string;
    readonly card: {
      readonly family: "instant" | "eternity";
      readonly value: number;
    };
    readonly section: number;
  }[];
}

const scenario = JSON.parse(
  readFileSync(
    fileURLToPath(new URL("fixtures/ch01-clk0-2p.json", import.meta.url)),
    "utf8",
  ),
) as Scenario;

const FAMILY_NAMES = { instant: "Instant", eternity: "Éternité" } as const;

test("wins a trial with 2 players, with the winning placements", async ({
  page,
}) => {
  await startPlacement(page, {
    seed: scenario.seed,
    players: scenario.playerCount,
    turnOrder: scenario.turnOrder,
  });

  for (const turn of scenario.turns) {
    const card = `${FAMILY_NAMES[turn.card.family]} ${String(turn.card.value)}`;
    await placeCard(page, turn.player, turn.section, card);
  }

  await expect(
    page.getByRole("heading", { name: "Résolution de l'horloge 1" }),
  ).toBeVisible();
  await revealAllSections(page);

  await expect(
    page.getByRole("heading", { name: "Horloge 1 réussie" }),
  ).toBeVisible();
  // Six sommes, toutes dans l'ordre croissant.
  await expect(
    page.getByRole("img", { name: /dans l'ordre croissant$/ }),
  ).toHaveCount(6);
  await page.getByRole("button", { name: "Horloge suivante" }).click();
  await expect(
    page.getByRole("heading", { name: "Chapitre 1, horloge 2 sur 4" }),
  ).toBeVisible();
});
