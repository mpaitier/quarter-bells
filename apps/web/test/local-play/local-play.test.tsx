import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { LocalPlay } from "../../src/local-play/local-play";
import { renderWithTranslations } from "../render-with-translations";

/**
 * Fixe l'ordre de passage dans l'ordre des noms (ana, ben…) et lance la
 * partie : le dernier joueur prend son rang tout seul.
 */
function chooseNameOrder(): void {
  const confirm = screen.getByRole("button", { name: "Commencer la partie" });
  while (confirm.hasAttribute("disabled")) {
    const choices = screen.getByRole("group", { name: /^Qui joue en/ });
    const [first] = within(choices).getAllByRole("button");
    if (first === undefined) {
      throw new Error("No player left to choose");
    }
    fireEvent.click(first);
  }
  fireEvent.click(confirm);
}

/**
 * Va jusqu'à la Pose : ordre de passage, l'hôte termine l'annonce, tout le
 * monde est prêt.
 */
async function startPlacement(): Promise<void> {
  chooseNameOrder();
  fireEvent.click(
    await screen.findByRole("button", { name: "Passer à la discussion" }),
  );
  fireEvent.click(
    await screen.findByRole("button", { name: "Tous les joueurs sont prêts" }),
  );
}

/** Le joueur suivant prend l'appareil et révèle sa main. */
async function reveal(player: string): Promise<void> {
  fireEvent.click(
    await screen.findByRole("button", {
      name: `Je suis ${player}, afficher ma main`,
    }),
  );
  await screen.findByText(`À vous de poser, ${player}`);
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

/** Ouvre le menu si besoin, et renvoie le choix du nombre de joueurs. */
function playersSelect(): HTMLElement {
  openMenu();
  return screen.getByRole("combobox", { name: "Joueurs" });
}

/** Ouvre le menu si besoin, et renvoie le bouton « Nouvelle partie ». */
function newGameButton(): HTMLElement {
  openMenu();
  return screen.getByRole("button", { name: "Nouvelle partie" });
}

function openMenu(): void {
  const burger = screen.getByRole("button", { name: "Menu" });
  if (burger.getAttribute("aria-expanded") !== "true") {
    fireEvent.click(burger);
  }
}

describe("LocalPlay", () => {
  it("puts the local game settings in the menu", () => {
    renderWithTranslations(<LocalPlay initialSeed={7} />);
    expect(
      screen.queryByRole("combobox", { name: "Joueurs" }),
    ).not.toBeInTheDocument();

    openMenu();

    expect(
      screen.getByRole("region", { name: "Partie locale" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: "Paramètres" }),
    ).toBeInTheDocument();
  });

  it("says that the local mode is a test mode", () => {
    renderWithTranslations(<LocalPlay initialSeed={7} />);
    expect(
      screen.getByText("Mode test : tous les joueurs sur le même écran"),
    ).toBeInTheDocument();
  });

  // Issue #38 : entre deux tours, rien de la table n'est visible.
  describe("handing the device over", () => {
    it("hides every hand until the first player reveals theirs", async () => {
      renderWithTranslations(<LocalPlay initialSeed={7} />);
      await startPlacement();

      expect(
        await screen.findByRole("heading", { name: "Au tour de ana" }),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole("region", { name: "Votre main" }),
      ).not.toBeInTheDocument();
      expect(screen.queryAllByRole("img")).toHaveLength(0);
      expect(
        screen.getByRole("button", { name: "Je suis ana, afficher ma main" }),
      ).toHaveFocus();

      await reveal("ana");
      expect(
        screen.getByRole("region", { name: "Votre main" }),
      ).toBeInTheDocument();
    });

    it("hides the table again after each placement", async () => {
      renderWithTranslations(<LocalPlay initialSeed={7} />);
      await startPlacement();
      await reveal("ana");

      placeFirstCard();

      expect(
        await screen.findByRole("heading", { name: "Au tour de ben" }),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole("region", { name: "Votre main" }),
      ).not.toBeInTheDocument();

      await reveal("ben");
      // La carte d'ana, posée face cachée, n'a pas de valeur pour ben.
      const placed = screen.getByRole("group", { name: "1 carte posée" });
      expect(within(placed).getByRole("img")).toHaveAccessibleName(
        /^(Instant|Éternité), face cachée$/,
      );
    });
  });

  // À 2 joueurs, la réserve rejoint la main quand chacun a posé 2 cartes.
  it("puts the reserve into the hand at the right time with 2 players", async () => {
    renderWithTranslations(<LocalPlay initialSeed={7} />);
    fireEvent.change(playersSelect(), {
      target: { value: "2" },
    });
    await startPlacement();
    await reveal("ana");

    const handSize = () =>
      within(screen.getByRole("region", { name: "Votre main" })).getAllByRole(
        "button",
      ).length;
    expect(handSize()).toBe(4);
    expect(
      screen.getByRole("list", { name: "Votre réserve" }),
    ).toBeInTheDocument();

    placeFirstCard();
    for (const player of ["ben", "ana", "ben"]) {
      await reveal(player);
      placeFirstCard();
    }
    await reveal("ana");

    expect(handSize()).toBe(4);
    expect(
      screen.queryByRole("list", { name: "Votre réserve" }),
    ).not.toBeInTheDocument();
  });

  it("starts a new game with another number of players", async () => {
    renderWithTranslations(<LocalPlay initialSeed={7} />);
    fireEvent.change(playersSelect(), {
      target: { value: "4" },
    });
    await startPlacement();
    await reveal("ana");
    expect(
      screen.getByRole("region", { name: "Main de dan" }),
    ).toBeInTheDocument();

    fireEvent.click(newGameButton());

    // Nouvelle partie : l'ordre de passage se choisit à nouveau.
    expect(
      screen.getByRole("heading", { name: "Ordre de passage" }),
    ).toBeInTheDocument();
  });

  // ADR 0020 : l'ordre choisi est celui de la partie, hôte compris.
  it("plays in the turn order chosen before the game", async () => {
    renderWithTranslations(<LocalPlay initialSeed={7} random={() => 0.99} />);
    fireEvent.click(screen.getByRole("button", { name: "cleo" }));
    fireEvent.click(screen.getByRole("button", { name: "Tirer au hasard" }));
    fireEvent.click(
      screen.getByRole("button", { name: "Commencer la partie" }),
    );

    fireEvent.click(
      await screen.findByRole("button", { name: "Passer à la discussion" }),
    );
    fireEvent.click(
      await screen.findByRole("button", {
        name: "Tous les joueurs sont prêts",
      }),
    );
    // cleo, puis le tirage (le dernier des restants : ben), puis ana.
    expect(
      await screen.findByRole("heading", { name: "Au tour de cleo" }),
    ).toBeInTheDocument();
  });

  // Au J3, chacun clique « Prêt » sur son appareil ; en local, on choisit
  // pour qui on clique.
  it("lets the test mode click « Prêt » for any player", async () => {
    renderWithTranslations(<LocalPlay initialSeed={7} />);
    chooseNameOrder();
    fireEvent.click(
      await screen.findByRole("button", { name: "Passer à la discussion" }),
    );

    fireEvent.change(
      await screen.findByRole("combobox", { name: "Écran de" }),
      { target: { value: "cleo" } },
    );
    fireEvent.click(
      await screen.findByRole("button", { name: "Je suis prêt" }),
    );

    expect(await screen.findByText("cleo est prêt")).toBeInTheDocument();
    expect(screen.getByText("ana réfléchit")).toBeInTheDocument();
  });

  // ADR 0021 : en local, « Tous les joueurs sont prêts » fait aussi avancer
  // la révélation.
  it("reveals the next section once everyone is ready", async () => {
    renderWithTranslations(<LocalPlay initialSeed={7} />);
    fireEvent.change(playersSelect(), {
      target: { value: "2" },
    });
    await startPlacement();
    for (let placed = 0; placed < 12; placed += 1) {
      await reveal(placed % 2 === 0 ? "ana" : "ben");
      placeFirstCard();
    }

    expect(
      await screen.findByRole("heading", { name: "Résolution de l'horloge 1" }),
    ).toBeInTheDocument();
    const sums = () =>
      screen.getAllByRole("img", { name: /^Somme de la section/ });
    expect(sums()).toHaveLength(1);

    fireEvent.click(
      screen.getByRole("button", { name: "Tous les joueurs sont prêts" }),
    );
    await waitFor(() => {
      expect(sums()).toHaveLength(2);
    });
  });

  it("ignores a player count it does not know", () => {
    renderWithTranslations(<LocalPlay initialSeed={7} />);
    const select = playersSelect();
    fireEvent.change(select, { target: { value: "9" } });
    expect(select).toHaveDisplayValue("3");
  });

  it("draws a seed when none is given", async () => {
    renderWithTranslations(<LocalPlay />);
    chooseNameOrder();
    expect(
      await screen.findByRole("button", { name: "Passer à la discussion" }),
    ).toBeInTheDocument();
  });
});
