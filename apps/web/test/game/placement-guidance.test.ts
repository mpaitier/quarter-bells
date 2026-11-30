import type { Violation } from "@quarter-bells/rules";
import { describe, expect, it } from "vitest";

import {
  forbiddenSections,
  playableCards,
  violatedRules,
} from "../../src/game/placement-guidance";
import {
  FIRST_PLACEMENT_ON_2,
  clockWithRules,
  placementGame,
  setupFor,
  viewOf,
} from "./views";

describe("forbiddenSections", () => {
  it("lists the sections the engine would refuse for the card", () => {
    const view = viewOf(
      placementGame(setupFor(FIRST_PLACEMENT_ON_2)),
      "ana",
      "placement",
    );
    const [card] = view.trial.ownSeat.hand;
    if (card === undefined) {
      throw new Error("Empty hand");
    }

    expect([...forbiddenSections(view, card.id)].sort()).toEqual([
      0, 1, 3, 4, 5,
    ]);
  });

  it("is empty on a clock without placement constraint", () => {
    const view = viewOf(
      placementGame(setupFor(clockWithRules())),
      "ana",
      "placement",
    );
    const [card] = view.trial.ownSeat.hand;
    if (card === undefined) {
      throw new Error("Empty hand");
    }
    expect(forbiddenSections(view, card.id).size).toBe(0);
  });
});

describe("playableCards", () => {
  it("lists every card that has a permitted placement", () => {
    const view = viewOf(
      placementGame(setupFor(FIRST_PLACEMENT_ON_2)),
      "ana",
      "placement",
    );
    expect(playableCards(view)).toEqual(
      new Set(view.trial.ownSeat.hand.map((card) => card.id)),
    );
  });
});

describe("violatedRules", () => {
  const clock = clockWithRules(
    {
      1: [
        { kind: "minCardCount", params: { min: 1 } },
        { kind: "maxSum", params: { max: 9 } },
      ],
      4: [{ kind: "sumInRange", params: { min: 9, max: 15 } }],
    },
    { clockRules: [{ kind: "maxSum", params: { max: 20 } }] },
  );

  it("points to the rule of the section that refused", () => {
    const violation: Violation = {
      kind: "maxSum",
      params: { max: 9 },
      section: 1,
      value: 12,
    };
    expect(violatedRules(clock, [violation])).toEqual(new Set(["section:1:1"]));
  });

  it("compares the parameters whatever their order", () => {
    const violation: Violation = {
      kind: "sumInRange",
      params: { max: 15, min: 9 },
      section: 4,
      value: 17,
    };
    expect(violatedRules(clock, [violation])).toEqual(new Set(["section:4:0"]));
  });

  it("points to a central rule of the clock", () => {
    const violation: Violation = {
      kind: "maxSum",
      params: { max: 20 },
      section: 3,
      value: 22,
    };
    expect(violatedRules(clock, [violation])).toEqual(new Set(["clock:0"]));
  });

  // Le plafond général de 24 n'a pas d'icône : le message l'explique seul.
  it("points to nothing for the general ceiling of 24", () => {
    const violation: Violation = {
      kind: "maxSum",
      params: { max: 24 },
      section: 3,
      value: 26,
    };
    expect(violatedRules(clock, [violation]).size).toBe(0);
  });
});
