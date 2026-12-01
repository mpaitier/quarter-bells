import { describe, expect, it } from "vitest";

import {
  isRevealDone,
  lastRevealedSection,
  revealedPlacements,
  revealedSums,
  ruleStatuses,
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

  describe("rule statuses", () => {
    // Toutes les cartes à 12 h : la section 0 dépasse 9, la section 1 (vide)
    // ne compte pas de carte Éternité, la section 2 (vide) vaut au plus 9.
    const clock = clockWithRules(
      {
        0: [{ kind: "maxSum", params: { max: 9 } }],
        1: [{ kind: "minCardCount", params: { min: 1, family: "eternity" } }],
        2: [{ kind: "maxSum", params: { max: 9 } }],
      },
      { noMaxSum: true, clockRules: [{ kind: "maxSum", params: { max: 99 } }] },
    );
    const report = () =>
      resolvedViewOf(resolvedGame(setupFor(clock)), "ana").trial.resolution;

    it("colors the rules of the revealed sections only", () => {
      const { violated, satisfied } = ruleStatuses(clock, report(), 2);
      expect(violated).toEqual(new Set(["section:0:0", "section:1:0"]));
      expect([...satisfied]).toEqual([]);
    });

    it("says a rule is met once its section is revealed", () => {
      const { satisfied } = ruleStatuses(clock, report(), 3);
      expect([...satisfied]).toEqual(["section:2:0"]);
    });

    // Une règle centrale vaut pour toutes les sections : respectée
    // seulement une fois tout révélé.
    it("says a clock rule is met at the end only", () => {
      expect(ruleStatuses(clock, report(), 5).satisfied.has("clock:0")).toBe(
        false,
      );
      expect(ruleStatuses(clock, report(), 6).satisfied.has("clock:0")).toBe(
        true,
      );
    });
  });
});
