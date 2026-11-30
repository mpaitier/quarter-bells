// evaluatePlacementOption est le chemin court de l'épreuve : une seule pose,
// sans évaluer toute la main quand ce n'est pas utile. Sa seule exigence est
// de rendre exactement l'option que listPlacementOptions donne pour cette
// carte et cette section. Les exemples reprennent les situations de
// list-placement-options.test.ts ; la propriété couvre le reste.

import { fc, it as itProp } from "@fast-check/vitest";
import { describe, expect, it } from "vitest";
import { toCardId, type Card, type CardValue } from "../../src/cards/card.js";
import type { Clock, SectionRule } from "../../src/clocks/clock.js";
import {
  evaluatePlacementOption,
  listPlacementOptions,
} from "../../src/evaluation/list-placement-options.js";
import type {
  Placement,
  PublicPlacement,
} from "../../src/placements/placement.js";
import { clockArb, poseArb } from "../support/arbitraries.js";
import { clockWith } from "../support/placement-clock.js";

function card(value: CardValue): Card {
  return { id: toCardId(`card-${String(value)}`), family: "instant", value };
}

function visible(sectionIndex: number, value: CardValue): Placement {
  return { sectionIndex, card: { family: "eternity", value }, faceUp: true };
}

function rankHere(rank: number): SectionRule {
  return { kind: "firstPlacements", params: { placementIndexes: [rank] } };
}

/** Chaque option de la main, calculée seule, est celle de la liste complète. */
function expectSameOptions(
  clock: Pick<Clock, "sections" | "clockRules" | "noMaxSum">,
  placements: readonly PublicPlacement[],
  hand: readonly Card[],
): void {
  const single = hand.flatMap((handCard) =>
    [0, 1, 2, 3, 4, 5].map((sectionIndex) =>
      evaluatePlacementOption(clock, placements, hand, handCard, sectionIndex),
    ),
  );
  expect(single).toEqual(listPlacementOptions(clock, placements, hand));
}

describe("evaluatePlacementOption", () => {
  it("permits a placement without violation", () => {
    expectSameOptions(clockWith({}), [], [card(3)]);
  });

  it("rejects a placement constraint, whatever the rest of the hand", () => {
    expectSameOptions(clockWith({ 2: [rankHere(0)] }), [], [card(3)]);
  });

  it("rejects a known bound when another placement is fully permitted", () => {
    expectSameOptions(
      clockWith({}),
      [visible(1, 11), visible(1, 10)],
      [card(5)],
    );
  });

  it("permits a known bound when nothing is fully permitted (ADR 0011)", () => {
    const clock = clockWith({ 1: [rankHere(2)] });
    const pose = [visible(1, 11), visible(1, 10)];
    expectSameOptions(clock, pose, [card(5), card(9)]);
    expect(
      evaluatePlacementOption(clock, pose, [card(5), card(9)], card(5), 1)
        .permitted,
    ).toBe(true);
  });

  it("rejects a bound and a constraint together", () => {
    expectSameOptions(
      clockWith({ 1: [rankHere(4)] }),
      [visible(1, 11), visible(1, 10), visible(3, 12), visible(3, 9)],
      [card(5)],
    );
  });

  // Sur des horloges et des poses quelconques : 1 à 4 cartes en main.
  itProp.prop([
    clockArb,
    poseArb,
    fc.array(
      fc.record({
        family: fc.constantFrom("instant" as const, "eternity" as const),
        value: fc.integer({ min: 1, max: 12 }),
      }),
      { minLength: 1, maxLength: 4 },
    ),
  ])("gives the option of listPlacementOptions", (clock, pose, faces) => {
    const hand = faces.map((face, position): Card => ({
      id: toCardId(`card-${String(position)}`),
      family: face.family,
      value: face.value as CardValue,
    }));
    expectSameOptions(clock, pose, hand);
  });
});
