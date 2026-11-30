import { describe, expect, it } from "vitest";

import {
  forbiddenSections,
  playableCards,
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
