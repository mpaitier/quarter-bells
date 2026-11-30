import { describe, expect, it } from "vitest";

import {
  assign,
  drawRandom,
  isComplete,
  remainingPlayers,
  startDraft,
} from "../../src/turn-order/turn-order-draft";

const PLAYERS = ["ana", "ben", "cleo"] as const;

describe("turn order draft", () => {
  it("starts with no rank given", () => {
    const draft = startDraft(PLAYERS);
    expect(draft.order).toEqual([]);
    expect(remainingPlayers(draft)).toEqual(PLAYERS);
    expect(isComplete(draft)).toBe(false);
  });

  it("gives the next rank to the chosen player", () => {
    const draft = assign(startDraft(PLAYERS), "cleo");
    expect(draft.order).toEqual(["cleo"]);
    expect(remainingPlayers(draft)).toEqual(["ana", "ben"]);
  });

  it("gives the last rank to the last player left", () => {
    const draft = assign(assign(startDraft(PLAYERS), "ben"), "ana");
    expect(draft.order).toEqual(["ben", "ana", "cleo"]);
    expect(isComplete(draft)).toBe(true);
  });

  it("ignores a player who already has a rank, or an unknown one", () => {
    const draft = assign(startDraft(PLAYERS), "ana");
    expect(assign(draft, "ana")).toBe(draft);
    expect(assign(draft, "zoe")).toBe(draft);
  });

  it("draws among the players left", () => {
    const draft = assign(startDraft(PLAYERS), "ana");
    expect(drawRandom(draft, () => 0).order).toEqual(["ana", "ben", "cleo"]);
    expect(drawRandom(draft, () => 0.99).order).toEqual(["ana", "cleo", "ben"]);
  });

  it("draws nothing once the order is complete", () => {
    const draft = assign(assign(startDraft(PLAYERS), "ana"), "ben");
    expect(drawRandom(draft, () => 0)).toBe(draft);
  });
});
