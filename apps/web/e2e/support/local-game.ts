// Actions d'une partie locale, pour les tests de bout en bout (issue #44).
// Tout passe par les rôles et les noms accessibles, comme un lecteur
// d'écran : un élément qu'on ne trouve pas ainsi est aussi un défaut
// d'accessibilité.

import { expect, type Locator, type Page } from "@playwright/test";

export interface LocalGameOptions {
  readonly seed: number;
  readonly players: 2 | 3 | 4;
  /** L'ordre de passage, désigné rang par rang. */
  readonly turnOrder: readonly string[];
}

/**
 * Ouvre une partie locale avec cette graine et ces joueurs, fixe l'ordre de
 * passage, passe l'annonce et déclare tout le monde prêt : la Pose commence.
 */
export async function startPlacement(
  page: Page,
  { seed, players, turnOrder }: LocalGameOptions,
): Promise<void> {
  await page.goto(`/?seed=${String(seed)}&players=${String(players)}`);
  // Le dernier joueur prend son rang tout seul.
  for (const player of turnOrder.slice(0, -1)) {
    await page
      .getByRole("group", { name: /^Qui joue en/ })
      .getByRole("button", { name: player, exact: true })
      .click();
  }
  await page.getByRole("button", { name: "Commencer la partie" }).click();
  await page.getByRole("button", { name: "Passer à la discussion" }).click();
  await everyoneReady(page);
}

/** Mode local : tous les joueurs se déclarent prêts d'un coup. */
export async function everyoneReady(page: Page): Promise<void> {
  await page
    .getByRole("button", { name: "Tous les joueurs sont prêts" })
    .click();
}

/** La main du joueur dont l'écran est affiché. */
export function ownHand(page: Page): Locator {
  return page.getByRole("region", { name: "Votre main" });
}

/** Le joueur du tour prend l'appareil et affiche sa main. */
export async function revealHand(page: Page, player: string): Promise<void> {
  await page
    .getByRole("button", { name: `Je suis ${player}, afficher ma main` })
    .click();
}

/** Heure d'une section, comme sur le cadran : 12 h, 2 h… 10 h. */
export function sectionHour(section: number): number {
  return section === 0 ? 12 : section * 2;
}

/**
 * La cible d'une section pour la carte choisie. Son nom dit aussi si la
 * pose y est interdite par le guidage.
 */
export function sectionTarget(page: Page, section: number): Locator {
  return page.getByRole("button", {
    name: new RegExp(
      `^Poser devant la section de ${String(sectionHour(section))} h`,
    ),
  });
}

/**
 * Le joueur du tour révèle sa main, choisit une carte (par son nom, ou la
 * première de sa main) et la pose devant la section.
 */
export async function placeCard(
  page: Page,
  player: string,
  section: number,
  card?: string,
): Promise<void> {
  await revealHand(page, player);
  const hand = ownHand(page);
  await (
    card === undefined
      ? hand.getByRole("button").first()
      : hand.getByRole("button", { name: card, exact: true })
  ).click();
  await sectionTarget(page, section).click();
}

/**
 * Révèle les sections une à une : à chacune, tout le monde est prêt
 * (ADR 0021). La section de départ l'est déjà.
 */
export async function revealAllSections(page: Page): Promise<void> {
  for (let section = 1; section < 6; section += 1) {
    await everyoneReady(page);
  }
  await expect(
    page.getByRole("button", { name: "Tous les joueurs sont prêts" }),
  ).toBeHidden();
}
