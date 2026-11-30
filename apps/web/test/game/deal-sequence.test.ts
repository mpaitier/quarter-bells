import { describe, expect, it } from "vitest";

import { dealSequence, dealtCounts } from "../../src/game/deal-sequence";

describe("dealSequence", () => {
  it("deals one card to each player in turn order, round after round", () => {
    const sequence = dealSequence([
      { player: "ana", hand: 2, reserve: 0 },
      { player: "ben", hand: 2, reserve: 0 },
      { player: "cleo", hand: 2, reserve: 0 },
    ]);
    expect(sequence.map((card) => card.player)).toEqual([
      "ana",
      "ben",
      "cleo",
      "ana",
      "ben",
      "cleo",
    ]);
    expect(sequence.at(-1)).toEqual({
      player: "cleo",
      pile: "hand",
      position: 1,
    });
  });

  it("deals the reserves of a 2-player game after the hands", () => {
    const sequence = dealSequence([
      { player: "ana", hand: 1, reserve: 1 },
      { player: "ben", hand: 1, reserve: 1 },
    ]);
    expect(sequence).toEqual([
      { player: "ana", pile: "hand", position: 0 },
      { player: "ben", pile: "hand", position: 0 },
      { player: "ana", pile: "reserve", position: 0 },
      { player: "ben", pile: "reserve", position: 0 },
    ]);
  });

  it("skips a player whose hand is already full", () => {
    const sequence = dealSequence([
      { player: "ana", hand: 2, reserve: 0 },
      { player: "ben", hand: 1, reserve: 0 },
    ]);
    expect(sequence.map((card) => card.player)).toEqual(["ana", "ben", "ana"]);
  });

  it("deals nothing to nobody", () => {
    expect(dealSequence([])).toEqual([]);
  });
});

describe("dealtCounts", () => {
  it("counts what each player has received so far", () => {
    const sequence = dealSequence([
      { player: "ana", hand: 1, reserve: 1 },
      { player: "ben", hand: 1, reserve: 1 },
    ]);
    const counts = dealtCounts(sequence, 3);
    expect(counts.get("ana")).toEqual({ hand: 1, reserve: 1 });
    expect(counts.get("ben")).toEqual({ hand: 1, reserve: 0 });
  });
});
