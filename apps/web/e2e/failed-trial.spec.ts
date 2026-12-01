import { expect, test } from "@playwright/test";

import {
  placeCard,
  revealAllSections,
  startPlacement,
} from "./support/local-game";

test("fails a trial and wins a bonus candle", async ({ page }) => {
  await startPlacement(page, {
    seed: 7,
    players: 2,
    turnOrder: ["ana", "ben"],
  });

  // Toutes les cartes à 12 h : les autres sections restent vides, l'épreuve
  // échoue quelle que soit la distribution.
  for (let turn = 0; turn < 12; turn += 1) {
    await placeCard(page, turn % 2 === 0 ? "ana" : "ben", 0);
  }
  await revealAllSections(page);

  await expect(
    page.getByRole("heading", { name: "Horloge 1 échouée" }),
  ).toBeVisible();
  await expect(
    page.getByRole("group", { name: "Bougie bonus gagnée : 1 sur 3" }),
  ).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Pourquoi l'horloge a échoué" }),
  ).toContainText("Section de 2 h : il faut au moins 1 carte");

  // La bougie gagnée est gardée pour la tentative suivante.
  await page.getByRole("button", { name: "Retenter l'horloge" }).click();
  await expect(
    page.getByRole("group", { name: "1 bougie bonus sur 3" }),
  ).toBeVisible();
});
