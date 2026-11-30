import { describe, expect, it } from "vitest";

import {
  isRevealDone,
  lastRevealedSection,
  revealedPlacements,
  revealedSums,
} from "../../src/game/reveal";
import {
  clockWithRules,
  resolvedGame,
  resolvedViewOf,
  setupFor,
} from "./views";

const resolution = () =>
  resolvedViewOf(resolvedGame(setupFor(clockWithRules())), "ana").trial
    .resolution;

describe("reveal", () => {
  it("is done once every section is revealed", () => {
    expect(isRevealDone(resolution(), 5)).toBe(false);
    expect(isRevealDone(resolution(), 6)).toBe(true);
  });

  it("points at the last revealed section, in reveal order", () => {
    const report = resolution();
    expect(lastRevealedSection(report, 0)).toBeUndefined();
    expect(lastRevealedSection(report, 1)).toBe(report.sections[0]?.section);
    expect(lastRevealedSection(report, 3)).toBe(report.sections[2]?.section);
  });

  it("gives the sums of the revealed sections only", () => {
    const sums = revealedSums(resolution(), 2);
    expect([...sums.keys()]).toEqual([0, 1]);
    expect(sums.get(1)).toEqual({ value: 0, ascending: false });
  });

  it("turns the cards of revealed sections face up", () => {
    const cards = revealedPlacements(resolution(), 1, "ana");
    expect(cards).toHaveLength(12);
    expect(cards.every((card) => card.faceUp && "value" in card.card)).toBe(
      true,
    );
  });

  it("keeps the other cards as they were placed", () => {
    const cards = revealedPlacements(resolution(), 0, "ana");
    const own = cards.filter((card) => card.player === "ana");
    const others = cards.filter((card) => card.player !== "ana");
    // Face cachée : ana voit encore ses propres valeurs (F-JEU-11), pas
    // celles des autres.
    expect(own.every((card) => !card.faceUp && "value" in card.card)).toBe(
      true,
    );
    expect(
      others.every((card) => !card.faceUp && !("value" in card.card)),
    ).toBe(true);
  });
});
