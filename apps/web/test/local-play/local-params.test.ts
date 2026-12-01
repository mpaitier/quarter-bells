import { MAX_SEED } from "@quarter-bells/rules";
import { describe, expect, it } from "vitest";

import { parseLocalParams } from "../../src/local-play/local-params";

describe("parseLocalParams", () => {
  it("reads the seed and the number of players", () => {
    expect(parseLocalParams("?seed=42&players=2")).toEqual({
      seed: 42,
      playerCount: 2,
    });
  });

  it("gives nothing without parameters", () => {
    expect(parseLocalParams("")).toEqual({});
  });

  it.each([
    ["a negative seed", "?seed=-1"],
    ["a decimal seed", "?seed=1.5"],
    ["a seed that is not a number", "?seed=abc"],
    ["a seed above the maximum", `?seed=${String(MAX_SEED + 1)}`],
  ])("ignores %s", (_case, search) => {
    expect(parseLocalParams(search)).toEqual({});
  });

  it.each(["?players=1", "?players=5", "?players=deux"])(
    "ignores a number of players the game does not allow (%s)",
    (search) => {
      expect(parseLocalParams(search)).toEqual({});
    },
  );

  it("keeps the valid parameter when the other is wrong", () => {
    expect(parseLocalParams("?seed=7&players=9")).toEqual({ seed: 7 });
  });
});
