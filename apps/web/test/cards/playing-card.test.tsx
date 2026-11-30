import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { PlayingCard } from "../../src/cards/playing-card";
import { renderWithTranslations } from "../render-with-translations";

describe("PlayingCard", () => {
  describe("front", () => {
    it("shows the value and the family symbol", () => {
      const { container } = renderWithTranslations(
        <PlayingCard family="instant" value={7} label="Instant 7" />,
      );
      expect(container.querySelector(".card-art__value")?.textContent).toBe(
        "7",
      );
      expect(
        container.querySelector(".card-art--front .family-glyph--instant"),
      ).not.toBeNull();
    });
  });

  describe("back", () => {
    it("shows the family, never a value", () => {
      const { container } = renderWithTranslations(
        <PlayingCard family="eternity" label="Éternité, face cachée" />,
      );
      expect(
        container.querySelector(".card-art--back .family-glyph--eternity"),
      ).not.toBeNull();
      expect(container.querySelector(".card-art__value")).toBeNull();
    });
  });

  // NF-ACC-01 : les familles diffèrent par la forme de leur symbole, donc
  // par leur tracé, et pas seulement par une classe de couleur.
  it("draws a different symbol for each family", () => {
    const { container } = renderWithTranslations(
      <>
        <PlayingCard family="instant" value={1} label="Instant 1" />
        <PlayingCard family="eternity" value={1} label="Éternité 1" />
      </>,
    );
    const [lightning, infinity] = [
      ...container.querySelectorAll(".family-glyph path"),
    ].map((path) => path.getAttribute("d"));
    expect(lightning).not.toBe(infinity);
  });

  describe("without a handler", () => {
    it("is an image named by its label, out of the tab order", () => {
      renderWithTranslations(
        <PlayingCard family="instant" label="Instant, face cachée" />,
      );
      expect(
        screen.getByRole("img", { name: "Instant, face cachée" }),
      ).toBeInTheDocument();
      expect(screen.queryByRole("button")).not.toBeInTheDocument();
    });
  });

  describe("with a handler", () => {
    it("is a button that selects the card", () => {
      const onSelect = vi.fn();
      renderWithTranslations(
        <PlayingCard
          family="instant"
          value={7}
          label="Instant 7"
          onSelect={onSelect}
        />,
      );

      fireEvent.click(screen.getByRole("button", { name: "Instant 7" }));

      expect(onSelect).toHaveBeenCalledOnce();
    });

    it("is raised and announced as pressed once selected", () => {
      renderWithTranslations(
        <PlayingCard
          family="instant"
          value={7}
          label="Instant 7"
          selected
          onSelect={vi.fn()}
        />,
      );
      const card = screen.getByRole("button", { name: "Instant 7" });

      expect(card).toHaveAttribute("aria-pressed", "true");
      expect(card).toHaveClass("playing-card--selected");
    });

    it("is not pressed by default", () => {
      renderWithTranslations(
        <PlayingCard
          family="eternity"
          value={2}
          label="Éternité 2"
          onSelect={vi.fn()}
        />,
      );
      const card = screen.getByRole("button", { name: "Éternité 2" });

      expect(card).toHaveAttribute("aria-pressed", "false");
      expect(card).not.toHaveClass("playing-card--selected");
    });
  });
});
