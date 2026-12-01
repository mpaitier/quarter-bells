import { describe, expect, it } from "vitest";

import { seatArea, tableSeats } from "../../src/game/table-seats";

describe("tableSeats", () => {
  it("puts two players face to face", () => {
    expect(tableSeats(["ana", "ben"], "ana")).toEqual([
      { player: "ana", angle: 180 },
      { player: "ben", angle: 0 },
    ]);
  });

  it("spaces three players 120° apart, in turn order, clockwise", () => {
    expect(tableSeats(["ana", "ben", "cleo"], "ana")).toEqual([
      { player: "ana", angle: 180 },
      { player: "ben", angle: 300 },
      { player: "cleo", angle: 60 },
    ]);
  });

  it("spaces four players 90° apart, starting from the viewer", () => {
    expect(tableSeats(["ana", "ben", "cleo", "dan"], "cleo")).toEqual([
      { player: "cleo", angle: 180 },
      { player: "dan", angle: 270 },
      { player: "ana", angle: 0 },
      { player: "ben", angle: 90 },
    ]);
  });
});

describe("seatArea", () => {
  it.each([
    [0, "top"],
    [60, "top-right"],
    [90, "right"],
    [270, "left"],
    [300, "top-left"],
  ] as const)("seats a player at %i° in the %s area", (angle, area) => {
    expect(seatArea(angle)).toBe(area);
  });
});
