import type { Violation } from "@quarter-bells/rules";
import { describe, expect, it } from "vitest";

import { violatedRules } from "../../src/clock/violated-rules";
import { clockWithRules } from "../game/views";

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
