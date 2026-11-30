import type { OtherSeat, OwnSeat } from "@quarter-bells/protocol";
import { toCardId } from "@quarter-bells/rules";
import { fireEvent, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { OtherHand } from "../../src/cards/other-hand";
import { OwnHand } from "../../src/cards/own-hand";
import { renderWithTranslations } from "../render-with-translations";

const OWN_SEAT: OwnSeat = {
  player: "ana",
  hand: [
    { id: toCardId("c-1"), family: "instant", value: 3 },
    { id: toCardId("c-2"), family: "eternity", value: 11 },
  ],
  reserve: [],
};

/** Noms accessibles des éléments, dans l'ordre du document. */
function names(elements: readonly HTMLElement[]): (string | null)[] {
  return elements.map((element) => element.getAttribute("aria-label"));
}

describe("OwnHand", () => {
  it("shows the cards of the player face up, in hand order", () => {
    renderWithTranslations(<OwnHand seat={OWN_SEAT} onSelect={vi.fn()} />);
    const hand = screen.getByRole("region", { name: "Votre main" });

    expect(names(within(hand).getAllByRole("button"))).toEqual([
      "Instant 3",
      "Éternité 11",
    ]);
  });

  it("selects a card by its identifier", () => {
    const onSelect = vi.fn();
    renderWithTranslations(<OwnHand seat={OWN_SEAT} onSelect={onSelect} />);

    fireEvent.click(screen.getByRole("button", { name: "Éternité 11" }));

    expect(onSelect).toHaveBeenCalledWith("c-2");
  });

  it("raises the selected card only", () => {
    renderWithTranslations(
      <OwnHand
        seat={OWN_SEAT}
        selectedCardId={toCardId("c-1")}
        onSelect={vi.fn()}
      />,
    );

    expect(screen.getByRole("button", { name: "Instant 3" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: "Éternité 11" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  it("shows plain images when the player cannot select", () => {
    renderWithTranslations(<OwnHand seat={OWN_SEAT} />);

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Instant 3" })).toBeInTheDocument();
  });

  it("shows the reserve from the back, without values", () => {
    renderWithTranslations(
      <OwnHand
        seat={{
          ...OWN_SEAT,
          reserve: [
            { id: toCardId("c-5"), family: "eternity" },
            { id: toCardId("c-6"), family: "instant" },
          ],
        }}
        onSelect={vi.fn()}
      />,
    );
    const reserve = screen.getByRole("list", { name: "Votre réserve" });

    expect(names(within(reserve).getAllByRole("img"))).toEqual([
      "Éternité, face cachée",
      "Instant, face cachée",
    ]);
    expect(within(reserve).queryByRole("button")).not.toBeInTheDocument();
  });

  it("has no reserve list when the reserve is empty", () => {
    renderWithTranslations(<OwnHand seat={OWN_SEAT} />);
    expect(
      screen.queryByRole("list", { name: "Votre réserve" }),
    ).not.toBeInTheDocument();
  });
});

describe("OtherHand", () => {
  const seat: OtherSeat = {
    player: "ben",
    hand: [
      { family: "instant" },
      { family: "eternity" },
      { family: "instant" },
    ],
    reserve: [{ family: "eternity" }],
  };

  it("shows the back of each card, named after the player", () => {
    const { container } = renderWithTranslations(<OtherHand seat={seat} />);
    const hand = screen.getByRole("region", { name: "Main de ben" });

    expect(
      within(hand).getAllByRole("img", { name: /face cachée$/ }),
    ).toHaveLength(4);
    expect(container.querySelector(".card-art--front")).toBeNull();
    expect(container.querySelector(".card-art__value")).toBeNull();
  });

  it("lists the reserve apart from the hand", () => {
    renderWithTranslations(<OtherHand seat={seat} />);
    const reserve = screen.getByRole("list", { name: "Réserve de ben" });

    expect(names(within(reserve).getAllByRole("img"))).toEqual([
      "Éternité, face cachée",
    ]);
  });

  it("cannot be selected", () => {
    renderWithTranslations(<OtherHand seat={seat} />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("has no reserve list when the reserve is empty", () => {
    renderWithTranslations(<OtherHand seat={{ ...seat, reserve: [] }} />);
    expect(
      screen.queryByRole("list", { name: "Réserve de ben" }),
    ).not.toBeInTheDocument();
  });
});
