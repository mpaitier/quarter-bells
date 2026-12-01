import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { GameMenu } from "../../src/menu/game-menu";
import { renderWithTranslations } from "../render-with-translations";

function renderMenu() {
  renderWithTranslations(
    <GameMenu>
      <p>Contenu du menu</p>
    </GameMenu>,
  );
  return screen.getByRole("button", { name: "Menu" });
}

describe("GameMenu", () => {
  it("is closed until the player opens it", () => {
    const burger = renderMenu();
    expect(burger).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText("Contenu du menu")).not.toBeInTheDocument();

    fireEvent.click(burger);

    expect(burger).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("region", { name: "Menu" })).toHaveTextContent(
      "Contenu du menu",
    );
    // Le focus entre dans le panneau, sur le bouton qui le ferme.
    expect(
      screen.getByRole("button", { name: "Fermer le menu" }),
    ).toHaveFocus();
  });

  it.each([
    [
      "the close button",
      () => {
        fireEvent.click(screen.getByRole("button", { name: "Fermer le menu" }));
      },
    ],
    [
      "the Escape key",
      () => {
        fireEvent.keyDown(screen.getByRole("region", { name: "Menu" }), {
          key: "Escape",
        });
      },
    ],
    [
      "a click beside the panel",
      () => {
        const backdrop = document.querySelector(".game-menu__backdrop");
        if (backdrop !== null) {
          fireEvent.click(backdrop);
        }
      },
    ],
  ])("closes with %s, and gives the focus back", (_way, closeMenu) => {
    const burger = renderMenu();
    fireEvent.click(burger);

    closeMenu();

    expect(screen.queryByText("Contenu du menu")).not.toBeInTheDocument();
    expect(burger).toHaveFocus();
  });

  it("ignores the other keys", () => {
    fireEvent.click(renderMenu());
    fireEvent.keyDown(screen.getByRole("region", { name: "Menu" }), {
      key: "a",
    });
    expect(screen.getByText("Contenu du menu")).toBeInTheDocument();
  });

  it("toggles with the burger button", () => {
    const burger = renderMenu();
    fireEvent.click(burger);
    fireEvent.click(burger);
    expect(burger).toHaveAttribute("aria-expanded", "false");
  });
});
