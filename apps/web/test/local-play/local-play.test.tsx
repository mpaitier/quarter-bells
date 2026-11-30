import { fireEvent, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { LocalPlay } from "../../src/local-play/local-play";
import { renderWithTranslations } from "../render-with-translations";

/** Va jusqu'à la Pose : l'hôte termine l'annonce, tout le monde est prêt. */
async function startPlacement(): Promise<void> {
  fireEvent.click(
    await screen.findByRole("button", { name: "Passer à la discussion" }),
  );
  fireEvent.click(
    await screen.findByRole("button", { name: "Tous les joueurs sont prêts" }),
  );
  await screen.findByText("À vous de poser, ana");
}

/** Pose la première carte de la main sur la première section permise. */
function placeFirstCard(): void {
  const hand = screen.getByRole("region", { name: "Votre main" });
  const [card] = within(hand).getAllByRole("button");
  if (card === undefined) {
    throw new Error("Empty hand");
  }
  fireEvent.click(card);
  const [target] = screen.getAllByRole("button", {
    name: /^Poser devant la section de \d+ h$/,
  });
  if (target === undefined) {
    throw new Error("No permitted section");
  }
  fireEvent.click(target);
}

// Parcours en local, par l'écran seulement : annonce, Discussion, puis la
// Pose passe d'un joueur à l'autre.
describe("LocalPlay", () => {
  it("plays a placement and hands the screen to the next player", async () => {
    renderWithTranslations(<LocalPlay initialSeed={7} />);
    await startPlacement();

    placeFirstCard();

    expect(await screen.findByText("À vous de poser, ben")).toBeInTheDocument();
    // La carte d'ana, posée face cachée, n'a plus de valeur pour ben.
    const placed = screen.getByRole("group", { name: "1 carte posée" });
    expect(within(placed).getByRole("img")).toHaveAccessibleName(
      /^(Instant|Éternité), face cachée$/,
    );
  });

  it("starts a new game with another number of players", async () => {
    renderWithTranslations(<LocalPlay initialSeed={7} />);
    fireEvent.change(screen.getByRole("combobox", { name: "Joueurs" }), {
      target: { value: "4" },
    });
    await startPlacement();
    expect(
      screen.getByRole("region", { name: "Main de dan" }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Nouvelle partie" }));

    expect(
      await screen.findByRole("button", { name: "Passer à la discussion" }),
    ).toBeInTheDocument();
  });

  it("ignores a player count it does not know", () => {
    renderWithTranslations(<LocalPlay initialSeed={7} />);
    const select = screen.getByRole("combobox", { name: "Joueurs" });
    fireEvent.change(select, { target: { value: "9" } });
    expect(select).toHaveDisplayValue("3");
  });

  it("draws a seed when none is given", async () => {
    renderWithTranslations(<LocalPlay />);
    expect(
      await screen.findByRole("button", { name: "Passer à la discussion" }),
    ).toBeInTheDocument();
  });
});
