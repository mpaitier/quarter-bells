import { fireEvent, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ClockWorkbench } from "../../src/workbench/clock-workbench";
import { renderWithTranslations } from "../render-with-translations";

/** Choisit une option d'une liste déroulante, par son texte. */
function choose(listName: string, optionName: string): void {
  const list = screen.getByRole("combobox", { name: listName });
  const option = within(list).getByRole<HTMLOptionElement>("option", {
    name: optionName,
  });
  fireEvent.change(list, { target: { value: option.value } });
}

describe("ClockWorkbench", () => {
  it("shows the first clock of chapter 1, without cards", () => {
    renderWithTranslations(<ClockWorkbench />);

    expect(
      screen.getByRole("combobox", { name: "Horloge" }),
    ).toHaveDisplayValue("Chapitre 1, horloge 1");
    expect(
      screen.getAllByRole("group", { name: "Aucune carte posée" }),
    ).toHaveLength(6);
  });

  it("switches to another clock of the game", () => {
    renderWithTranslations(<ClockWorkbench />);

    choose("Horloge", "Chapitre 1, horloge 3");

    expect(
      screen.getByRole("img", { name: "La section vaut au plus 9" }),
    ).toBeInTheDocument();
  });

  it("moves the needle to the chosen start section, until the clock changes", () => {
    renderWithTranslations(<ClockWorkbench />);

    choose("Section de départ", "Section de 6 h");
    expect(
      screen.getByRole("group", { name: "Section de 6 h, section de départ" }),
    ).toBeInTheDocument();

    choose("Horloge", "Chapitre 1, horloge 2");
    expect(
      screen.getByRole("combobox", { name: "Section de départ" }),
    ).toHaveDisplayValue("Section de 12 h");
  });

  it("shows the sample cards on demand", () => {
    renderWithTranslations(<ClockWorkbench />);

    fireEvent.click(
      screen.getByRole("checkbox", { name: "Afficher des cartes d'exemple" }),
    );

    const section = screen.getByRole("group", { name: "Section de 10 h" });
    expect(
      within(section).getByRole("group", { name: "4 cartes posées" }),
    ).toBeInTheDocument();
  });

  it("selects a card of the hand on click and releases it on a second click", () => {
    renderWithTranslations(<ClockWorkbench />);
    const hand = screen.getByRole("region", { name: "Votre main" });
    const [card] = within(hand).getAllByRole("button");
    if (card === undefined) {
      throw new Error("No card in the hand");
    }

    fireEvent.click(card);
    expect(card).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(card);
    expect(card).toHaveAttribute("aria-pressed", "false");
  });

  // Les mains d'exemple viennent d'une vraie distribution : le nombre de
  // cartes suit les règles selon le nombre de joueurs.
  it.each([
    ["2", ["ben"], 4, 2],
    ["3", ["ben", "cleo"], 4, 0],
    ["4", ["ben", "cleo", "dan"], 3, 0],
  ])(
    "deals the sample hands of a %s-player game",
    (count, others, handSize, reserveSize) => {
      renderWithTranslations(<ClockWorkbench />);
      choose("Joueurs", count);

      const ownHand = screen.getByRole("region", { name: "Votre main" });
      expect(within(ownHand).getAllByRole("button")).toHaveLength(handSize);
      expect(
        screen.queryAllByRole("img", { name: /face cachée$/ }).length,
      ).toBe(
        // Réserve du joueur, mains et réserves des autres, tous de dos.
        reserveSize + others.length * (handSize + reserveSize),
      );
      for (const player of others) {
        expect(
          screen.getByRole("region", { name: `Main de ${player}` }),
        ).toBeInTheDocument();
      }
    },
  );
});
