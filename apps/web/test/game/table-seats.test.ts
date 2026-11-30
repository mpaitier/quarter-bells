import { describe, expect, it } from "vitest";

import { seatPosition, tableSeats } from "../../src/game/table-seats";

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

describe("seatPosition", () => {
  it("places the seats on a circle around the center of the table", () => {
    expect(seatPosition(0)).toEqual({ left: 50, top: 10 });
    expect(seatPosition(90)).toEqual({ left: 90, top: 50 });
    expect(seatPosition(180)).toEqual({ left: 50, top: 90 });
    expect(seatPosition(270)).toEqual({ left: 10, top: 50 });
  });
});
