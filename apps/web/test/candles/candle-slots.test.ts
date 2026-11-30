import { describe, expect, it } from "vitest";

import { candleSlots } from "../../src/candles/candle-slots";

describe("candleSlots", () => {
  it("puts the base candles, the bonus candles, then the empty bonus slots", () => {
    expect(candleSlots({ base: 2, bonus: 1, maxBonus: 3 })).toEqual([
      { kind: "base", state: "lit" },
      { kind: "base", state: "lit" },
      { kind: "bonus", state: "lit" },
      { kind: "bonus", state: "empty" },
      { kind: "bonus", state: "empty" },
    ]);
  });

  it("spends the candles from left to right", () => {
    expect(
      candleSlots({ base: 2, bonus: 1, spent: 2, maxBonus: 1 }).map(
        (slot) => slot.state,
      ),
    ).toEqual(["spent", "spent", "lit"]);
  });

  it("shows only the bonus slots before the deal", () => {
    expect(candleSlots({ bonus: 0, maxBonus: 2 })).toEqual([
      { kind: "bonus", state: "empty" },
      { kind: "bonus", state: "empty" },
    ]);
  });

  it("has nothing to show without base candle nor bonus slot", () => {
    expect(candleSlots({ bonus: 0, maxBonus: 0 })).toEqual([]);
  });
});
