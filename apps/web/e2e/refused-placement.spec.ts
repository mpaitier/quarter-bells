import { expect, test } from "@playwright/test";

import {
  ownHand,
  placeCard,
  revealHand,
  sectionTarget,
  startPlacement,
} from "./support/local-game";

// ch01-clk0 : la section de 8 h (section 4) demande exactement 2 cartes.
const EXACTLY_TWO = 4;

test("refuses a placement, then guides the player", async ({ page }) => {
  await startPlacement(page, {
    seed: 7,
    players: 2,
    turnOrder: ["ana", "ben"],
  });
  await placeCard(page, "ana", EXACTLY_TWO);
  await placeCard(page, "ben", EXACTLY_TWO);

  // Une troisième carte : le guidage signale la section interdite…
  await revealHand(page, "ana");
  await ownHand(page).getByRole("button").first().click();
  const target = sectionTarget(page, EXACTLY_TWO);
  await expect(target).toHaveAccessibleName(
    "Poser devant la section de 8 h, pose interdite",
  );

  // … et le moteur refuse la pose : la règle est expliquée et mise en avant.
  await target.click();
  await expect(page.getByRole("alert")).toContainText("Pose refusée");
  await expect(
    page.getByRole("img", { name: "Exactement 2 cartes devant cette section" }),
  ).toHaveClass(/rule-icon--highlighted/);
  // La carte revient dans la main : c'est toujours au tour d'ana.
  await expect(page.getByText("À vous de poser, ana")).toBeVisible();

  // Sans guidage, le joueur est libre (ADR 0019).
  await page.getByRole("button", { name: "Menu" }).click();
  await page.getByRole("checkbox", { name: "Guidage des poses" }).uncheck();
  await page.getByRole("button", { name: "Fermer le menu" }).click();
  await ownHand(page).getByRole("button").first().click();
  await expect(sectionTarget(page, EXACTLY_TWO)).toHaveAccessibleName(
    "Poser devant la section de 8 h",
  );
  await sectionTarget(page, EXACTLY_TWO).click();
  await expect(
    page.getByRole("heading", { name: "Au tour de ben" }),
  ).toBeVisible();
});
