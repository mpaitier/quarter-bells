import type { PlacementView } from "@quarter-bells/protocol";
import { act, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { PlacementScreen } from "../../src/game/placement-screen";
import { GameGatewayProvider } from "../../src/gateway/game-gateway-provider";
import { SettingsContext } from "../../src/settings/settings-context";
import { createSettingsStore } from "../../src/settings/settings-store";
import { createFakeGateway, type FakeGateway } from "../gateway/support";
import { renderWithTranslations } from "../render-with-translations";
import {
  FIRST_PLACEMENT_ON_2,
  clockWithRules,
  placementGame,
  setupFor,
  viewOf,
} from "./views";

interface Rendered {
  readonly gateway: FakeGateway;
  readonly view: PlacementView;
}

function renderPlacement(
  view: PlacementView,
  { guidance = true }: { guidance?: boolean } = {},
): Rendered {
  const gateway = createFakeGateway(view);
  const store = createSettingsStore(undefined);
  store.update({ guidance });
  renderWithTranslations(
    <SettingsContext value={store}>
      <GameGatewayProvider gateway={gateway}>
        <PlacementScreen view={view} />
      </GameGatewayProvider>
    </SettingsContext>,
  );
  return { gateway, view };
}

/** Vue d'ana au début de la Pose, sur une horloge donnée. */
function anaView(clock = FIRST_PLACEMENT_ON_2): PlacementView {
  return viewOf(placementGame(setupFor(clock)), "ana", "placement");
}

function handButtons(): HTMLElement[] {
  return within(
    screen.getByRole("region", { name: "Votre main" }),
  ).getAllByRole("button");
}

function firstCard(): HTMLElement {
  const [card] = handButtons();
  if (card === undefined) {
    throw new Error("Empty hand");
  }
  return card;
}

function section(name: RegExp): HTMLElement {
  return screen.getByRole("button", { name });
}

describe("PlacementScreen", () => {
  it("tells everyone whose turn it is", () => {
    renderPlacement(anaView());
    expect(screen.getByText("À vous de poser, ana")).toBeInTheDocument();
  });

  it("asks for a card before showing the sections", () => {
    renderPlacement(anaView());
    expect(
      screen.getByText("Choisissez une carte de votre main."),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /^Poser devant/ }),
    ).not.toBeInTheDocument();
  });

  describe("with a card selected", () => {
    it("lets the player choose a section", () => {
      renderPlacement(anaView());
      fireEvent.click(firstCard());

      expect(
        screen.getAllByRole("button", { name: /^Poser devant/ }),
      ).toHaveLength(6);
      expect(
        screen.getByText(/^Choisissez une section pour/),
      ).toBeInTheDocument();
    });

    it("marks the sections the engine would refuse (F-JEU-08)", () => {
      renderPlacement(anaView());
      fireEvent.click(firstCard());

      expect(
        screen.getAllByRole("button", { name: /pose interdite$/ }),
      ).toHaveLength(5);
      expect(section(/^Poser devant la section de 4 h$/)).not.toHaveClass(
        "clock-face__target--forbidden",
      );
      expect(section(/section de 2 h, pose interdite/)).toHaveClass(
        "clock-face__target--forbidden",
      );
    });

    it("places the card face down on the chosen section", () => {
      const { gateway } = renderPlacement(anaView());
      const card = firstCard();
      fireEvent.click(card);

      fireEvent.click(section(/^Poser devant la section de 4 h$/));

      expect(gateway.send).toHaveBeenCalledWith({
        type: "placeCard",
        cardId: anaView().trial.ownSeat.hand[0]?.id,
        sectionIndex: 2,
        faceUp: false,
        guided: true,
      });
    });

    it("lets an unguided player cross a known bound (ADR 0019)", () => {
      const { gateway } = renderPlacement(anaView(), { guidance: false });
      fireEvent.click(firstCard());

      fireEvent.click(section(/^Poser devant la section de 2 h$/));

      expect(gateway.send).toHaveBeenCalledWith(
        expect.objectContaining({ sectionIndex: 1, guided: false }),
      );
    });

    it("places it face up when asked, spending a candle", () => {
      const { gateway } = renderPlacement(anaView());
      fireEvent.click(firstCard());
      const candle = screen.getByRole("button", {
        name: "Poser face visible (1 bougie)",
      });
      fireEvent.click(candle);
      expect(candle).toHaveAttribute("aria-pressed", "true");

      fireEvent.click(section(/^Poser devant la section de 4 h$/));

      expect(gateway.send).toHaveBeenCalledWith(
        expect.objectContaining({ faceUp: true }),
      );
    });

    it("places it from the keyboard", () => {
      const { gateway } = renderPlacement(anaView());
      fireEvent.click(firstCard());

      fireEvent.keyDown(section(/^Poser devant la section de 4 h$/), {
        key: "Enter",
      });
      fireEvent.keyDown(section(/^Poser devant la section de 4 h$/), {
        key: " ",
      });
      fireEvent.keyDown(section(/^Poser devant la section de 4 h$/), {
        key: "a",
      });

      expect(gateway.send).toHaveBeenCalledTimes(2);
    });

    it.each([
      [
        "a second click on the card",
        () => {
          fireEvent.click(firstCard());
        },
      ],
      [
        "the cancel button",
        () => {
          fireEvent.click(
            screen.getByRole("button", { name: "Annuler la sélection" }),
          );
        },
      ],
      [
        "the Escape key",
        () => {
          fireEvent.keyDown(firstCard(), { key: "Escape" });
        },
      ],
    ])("cancels the selection with %s", (_, cancel) => {
      renderPlacement(anaView());
      fireEvent.click(firstCard());

      cancel();

      expect(firstCard()).toHaveAttribute("aria-pressed", "false");
      expect(
        screen.queryByRole("button", { name: /^Poser devant/ }),
      ).not.toBeInTheDocument();
    });

    it("ignores other keys", () => {
      renderPlacement(anaView());
      fireEvent.click(firstCard());
      fireEvent.keyDown(firstCard(), { key: "Tab" });
      expect(firstCard()).toHaveAttribute("aria-pressed", "true");
    });
  });

  describe("dealing (F-JEU-02)", () => {
    afterEach(() => {
      vi.useRealTimers();
      vi.unstubAllGlobals();
    });

    const step = (name: string) =>
      within(
        screen.getByRole("list", { name: "Phases de l'épreuve" }),
      ).getByText(name);

    it("deals one card at a time from the deck, in turn order", () => {
      vi.useFakeTimers();
      vi.stubGlobal("matchMedia", () => ({ matches: false }));
      const view = anaView();
      renderPlacement(view);
      const dealtIn = (hand: HTMLElement) =>
        hand.querySelectorAll("li:not(.hand__slot--undealt)").length;
      const own = () => screen.getByRole("region", { name: "Votre main" });
      const ben = () => screen.getByRole("region", { name: /^Main de ben/ });
      const tick = () => {
        act(() => {
          vi.advanceTimersByTime(220);
        });
      };

      expect(step("Distribution")).toHaveAttribute("aria-current", "step");
      expect(document.querySelector(".deal-deck")).not.toBeNull();
      expect(dealtIn(own())).toBe(0);
      // Pas de sélection tant que la main n'est pas complète.
      expect(within(own()).queryAllByRole("button")).toHaveLength(0);

      tick();
      expect([dealtIn(own()), dealtIn(ben())]).toEqual([1, 0]);
      tick();
      expect([dealtIn(own()), dealtIn(ben())]).toEqual([1, 1]);
      tick();
      expect([dealtIn(own()), dealtIn(ben())]).toEqual([2, 1]);

      // Les 9 cartes qui restent, puis le trajet de la dernière.
      for (let card = 0; card < 9; card += 1) {
        tick();
      }
      expect(step("Distribution")).toHaveAttribute("aria-current", "step");
      act(() => {
        vi.advanceTimersByTime(450);
      });
      expect(step("Pose")).toHaveAttribute("aria-current", "step");
      expect(document.querySelector(".deal-deck")).toBeNull();
      expect(document.querySelectorAll(".hand__slot--undealt")).toHaveLength(0);
      expect(view.turnOrder).toEqual(["ana", "ben"]);
    });

    it("does not deal when the system asks for reduced motion", () => {
      vi.stubGlobal("matchMedia", () => ({ matches: true }));
      renderPlacement(anaView());
      expect(step("Pose")).toHaveAttribute("aria-current", "step");
    });
  });

  describe("candles", () => {
    it("shows the candles left", () => {
      renderPlacement(anaView());
      expect(
        screen.getByRole("group", { name: "2 bougies disponibles sur 2" }),
      ).toBeInTheDocument();
    });

    it("lets the player change their mind before placing", () => {
      const { gateway } = renderPlacement(anaView());
      fireEvent.click(firstCard());
      const candle = screen.getByRole("button", {
        name: "Poser face visible (1 bougie)",
      });
      fireEvent.click(candle);
      fireEvent.click(candle);
      expect(candle).toHaveAttribute("aria-pressed", "false");

      fireEvent.click(section(/^Poser devant la section de 4 h$/));
      expect(gateway.send).toHaveBeenCalledWith(
        expect.objectContaining({ faceUp: false }),
      );
    });

    it("hides the face-up option without a candle", () => {
      const view = anaView();
      renderPlacement({
        ...view,
        trial: {
          ...view.trial,
          candles: { base: 2, bonus: 1, spent: 3 },
        },
      });

      expect(
        screen.queryByRole("button", {
          name: "Poser face visible (1 bougie)",
        }),
      ).not.toBeInTheDocument();
      expect(
        screen.getByRole("group", {
          name: "Plus de bougie sur 3, dont 1 bonus",
        }),
      ).toBeInTheDocument();
    });
  });

  describe("after a refusal (F-JEU-20)", () => {
    function refuse(gateway: FakeGateway): void {
      act(() => {
        gateway.emit({
          type: "commandRejected",
          command: { type: "stop" },
          rejection: {
            reason: "ruleViolation",
            violations: [
              {
                kind: "firstPlacements",
                params: { placementIndexes: [0] },
                section: 2,
                placementIndex: 0,
                attemptedSection: 0,
              },
            ],
          },
        });
      });
    }

    it("puts the card back, explains the rule, highlights it and makes the valid cards glow", () => {
      const { gateway } = renderPlacement(anaView());
      fireEvent.click(firstCard());

      refuse(gateway);

      expect(firstCard()).toHaveAttribute("aria-pressed", "false");
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Pose refusée : La pose n° 1 se fait devant cette section (section de 4 h).",
      );
      expect(
        screen.getByRole("img", {
          name: "La pose n° 1 se fait devant cette section",
        }),
      ).toHaveClass("rule-icon--highlighted");
      for (const card of handButtons()) {
        expect(card).toHaveClass("playing-card--glowing");
      }
    });

    it("clears the guidance on the next selection", () => {
      const { gateway } = renderPlacement(anaView());
      refuse(gateway);

      fireEvent.click(firstCard());

      expect(screen.getByRole("alert")).toBeEmptyDOMElement();
      expect(firstCard()).not.toHaveClass("playing-card--glowing");
    });

    it("only explains the refusal when the guidance is off", () => {
      const { gateway } = renderPlacement(anaView(), { guidance: false });
      fireEvent.click(firstCard());
      expect(
        screen.queryAllByRole("button", { name: /pose interdite$/ }),
      ).toHaveLength(0);

      refuse(gateway);

      expect(screen.getByRole("alert")).not.toBeEmptyDOMElement();
      expect(firstCard()).not.toHaveClass("playing-card--glowing");
      expect(
        screen.getByRole("img", {
          name: "La pose n° 1 se fait devant cette section",
        }),
      ).not.toHaveClass("rule-icon--highlighted");
    });

    it("explains other refusals without highlighting", () => {
      const { gateway } = renderPlacement(anaView());
      act(() => {
        gateway.emit({
          type: "commandRejected",
          command: { type: "stop" },
          rejection: { reason: "noCandleLeft" },
        });
      });
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Plus de bougie : posez cette carte face cachée.",
      );
      expect(firstCard()).not.toHaveClass("playing-card--glowing");
    });
  });

  describe("when it is another player's turn", () => {
    it("shows whose turn it is and lets nothing be selected", () => {
      const game = placementGame(setupFor(clockWithRules()));
      renderPlacement(viewOf(game, "ben", "placement"));

      expect(screen.getByText("Au tour de ana")).toBeInTheDocument();
      expect(
        within(
          screen.getByRole("region", { name: "Votre main" }),
        ).queryAllByRole("button"),
      ).toHaveLength(0);
      expect(
        screen.getByRole("region", { name: "Main de ana, à son tour" }),
      ).toBeInTheDocument();
      // Pas son tour : les bougies se regardent, elles ne se cliquent pas.
      expect(
        screen.queryByRole("button", { name: "Poser face visible (1 bougie)" }),
      ).not.toBeInTheDocument();
    });
  });
});
