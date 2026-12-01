import type { ResolvedView } from "@quarter-bells/protocol";
import { act, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ResolutionScreen } from "../../src/game/resolution-screen";
import { GameGatewayProvider } from "../../src/gateway/game-gateway-provider";
import { createFakeGateway, type FakeGateway } from "../gateway/support";
import { renderWithTranslations } from "../render-with-translations";
import {
  clockWithRules,
  resolvedGame,
  resolvedViewOf,
  setupFor,
} from "./views";

const SETUP = setupFor(clockWithRules());

function renderResolution(view: ResolvedView): {
  gateway: FakeGateway;
  rerender: (next: ResolvedView) => void;
} {
  const gateway = createFakeGateway(view);
  const tree = (current: ResolvedView) => (
    <GameGatewayProvider gateway={gateway}>
      <ResolutionScreen view={current} />
    </GameGatewayProvider>
  );
  const { rerender } = renderWithTranslations(tree(view));
  return {
    gateway,
    rerender: (next) => {
      rerender(tree(next));
    },
  };
}

/** La vue d'ana sur l'épreuve ratée : seule la section de départ est révélée. */
function revealingView(): ResolvedView {
  return resolvedViewOf(resolvedGame(SETUP), "ana");
}

/** La même épreuve, toutes ses sections révélées. */
function revealedView(): ResolvedView {
  return { ...revealingView(), revealedSections: 6 };
}

const sums = () =>
  screen.queryAllByRole("img", { name: /^Somme de la section/ });

describe("ResolutionScreen", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  describe("while revealing (ADR 0021)", () => {
    it("shows only the revealed sections, without the outcome", () => {
      renderResolution(revealingView());

      expect(
        screen.getByRole("heading", { name: "Résolution de l'horloge 1" }),
      ).toBeInTheDocument();
      expect(sums()).toHaveLength(1);
      // Les 12 cartes sont dans la section de départ, déjà révélée.
      expect(
        screen.getAllByRole("img", { name: /face visible$/ }),
      ).toHaveLength(12);
      expect(
        screen.queryByRole("region", { name: "Pourquoi l'horloge a échoué" }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "Retenter l'horloge" }),
      ).not.toBeInTheDocument();
      // La bougie bonus gagnée trahirait l'échec : elle attend la fin.
      expect(
        screen.getByRole("group", { name: "Aucune bougie bonus sur 3" }),
      ).toBeInTheDocument();
    });

    it("keeps the cards of unrevealed sections as they were placed", () => {
      const view = revealingView();
      // Pas encore révélée : les cartes posées face cachée par les autres
      // restent de dos ; celles d'ana gardent leur valeur pour elle.
      renderResolution({ ...view, revealedSections: 0 });
      expect(
        screen.getAllByRole("img", { name: /, posée face cachée$/ }).length,
      ).toBeGreaterThan(0);
      expect(
        screen.getAllByRole("img", { name: /, face cachée$/ }).length,
      ).toBeGreaterThan(0);
      expect(sums()).toHaveLength(0);
    });

    it("lets each player get ready for the next section", () => {
      const { gateway } = renderResolution(revealingView());
      expect(
        screen.getByText("Section suivante quand tout le monde est prêt."),
      ).toBeInTheDocument();

      fireEvent.click(screen.getByRole("button", { name: "Je suis prêt" }));

      expect(gateway.send).toHaveBeenCalledWith({
        type: "setReady",
        ready: true,
      });
      expect(
        within(
          screen.getByRole("list", { name: "Statut des joueurs" }),
        ).getAllByRole("listitem"),
      ).toHaveLength(2);
    });

    it("turns the needle clockwise to the next section", () => {
      const view = revealingView();
      const { rerender } = renderResolution(view);
      rerender({ ...view, revealedSections: 2 });

      expect(sums()).toHaveLength(2);
      expect(
        document.querySelector<SVGGElement>(".clock-face__needle")?.style
          .transform,
      ).toBe("rotate(60deg)");
      expect(screen.getByRole("group", { name: "Section de 2 h" })).toHaveClass(
        "clock-face__section--revealing",
      );
    });
  });

  it("circles in green the rules met by the revealed sections", () => {
    const clock = clockWithRules({
      1: [{ kind: "maxSum", params: { max: 9 } }],
    });
    const view = resolvedViewOf(resolvedGame(setupFor(clock)), "ana");
    const { rerender } = renderResolution(view);
    const rule = () =>
      screen.getByRole("img", { name: /^La section vaut au plus 9/ });
    expect(rule()).not.toHaveClass("rule-icon--satisfied");

    // La section de 2 h est vide : elle vaut 0, au plus 9.
    rerender({ ...view, revealedSections: 2 });
    expect(rule()).toHaveClass("rule-icon--satisfied");
    expect(rule()).toHaveAccessibleName("La section vaut au plus 9, respectée");
  });

  describe("the animation (NF-ACC-02)", () => {
    it("plays each section, and can be skipped", () => {
      vi.useFakeTimers();
      vi.stubGlobal("matchMedia", () => ({ matches: false }));
      const view = revealingView();
      const { rerender } = renderResolution(view);
      const clock = () => document.querySelector("svg.clock-face");

      expect(clock()).toHaveClass("clock-face--animated");
      act(() => {
        vi.advanceTimersByTime(1500);
      });
      expect(clock()).not.toHaveClass("clock-face--animated");

      rerender({ ...view, revealedSections: 2 });
      expect(clock()).toHaveClass("clock-face--animated");
      fireEvent.click(
        screen.getByRole("button", { name: "Passer l'animation" }),
      );
      expect(clock()).not.toHaveClass("clock-face--animated");
      expect(
        screen.queryByRole("button", { name: "Passer l'animation" }),
      ).not.toBeInTheDocument();
    });

    it("does not play when the system asks for reduced motion", () => {
      vi.stubGlobal("matchMedia", () => ({ matches: true }));
      renderResolution(revealingView());
      expect(document.querySelector("svg.clock-face")).not.toHaveClass(
        "clock-face--animated",
      );
    });
  });

  describe("once every section is revealed", () => {
    it("shows the outcome, the sums and lets the host retry", () => {
      const { gateway } = renderResolution(revealedView());

      expect(
        screen.getByRole("heading", { name: "Horloge 1 échouée" }),
      ).toBeInTheDocument();
      expect(sums()).toHaveLength(6);
      expect(
        screen.queryByRole("button", { name: "Je suis prêt" }),
      ).not.toBeInTheDocument();
      expect(
        screen.getByRole("group", { name: "Bougie bonus gagnée : 1 sur 3" }),
      ).toBeInTheDocument();
      fireEvent.click(
        screen.getByRole("button", { name: "Retenter l'horloge" }),
      );
      expect(gateway.send).toHaveBeenCalledWith({ type: "retry" });
    });

    it("lists the conditions that were not met, in reveal order", () => {
      const view = revealedView();
      renderResolution(view);

      const reasons = within(
        screen.getByRole("region", { name: "Pourquoi l'horloge a échoué" }),
      ).getAllByRole("listitem");
      expect(reasons).toHaveLength(view.trial.resolution.violations.length);
      expect(reasons[0]).toHaveTextContent(
        "Section de 12 h : elle vaut 80, plus que le maximum de 24.",
      );
      expect(reasons[1]).toHaveTextContent(
        "Section de 2 h : il faut au moins 1 carte, il y en a 0.",
      );
      expect(reasons.at(-1)).toHaveTextContent(/^Section de 10 h/);
    });

    it("lets the host go on after a success, without any reason", () => {
      const view = revealedView();
      const { gateway } = renderResolution({
        ...view,
        phase: "succeeded",
        trial: {
          ...view.trial,
          candles: { ...view.trial.candles, bonus: 2 },
          bonusCandlesAfter: 0,
          resolution: {
            ...view.trial.resolution,
            succeeded: true,
            violations: [],
          },
        },
      });

      expect(
        screen.queryByRole("region", { name: "Pourquoi l'horloge a échoué" }),
      ).not.toBeInTheDocument();
      // Les bonus de l'épreuve finie restent affichés jusqu'à l'horloge
      // suivante.
      expect(
        screen.getByRole("group", { name: "2 bougies bonus sur 3" }),
      ).toBeInTheDocument();
      // L'épreuve de test est la seule horloge de son chapitre.
      fireEvent.click(
        screen.getByRole("button", { name: "Terminer le chapitre" }),
      );
      expect(gateway.send).toHaveBeenCalledWith({ type: "continue" });
    });

    it("gives no decision to the other players, and says who decides", () => {
      renderResolution({ ...revealedView(), viewer: "ben" });
      expect(
        screen.queryByRole("button", { name: "Retenter l'horloge" }),
      ).not.toBeInTheDocument();
      expect(screen.getByText("ana choisit la suite.")).toBeInTheDocument();
    });
  });

  // Issue #42 : la décision prévue par les règles, selon l'issue.
  describe("the host decision", () => {
    it("goes on to the next clock after a success", () => {
      const view = revealedView();
      const { gateway } = renderResolution({
        ...view,
        phase: "succeeded",
        clockCount: 4,
      });
      expect(
        screen.getByText(
          "Bravo, l'horloge est réussie ! Les bougies bonus repartent à zéro.",
        ),
      ).toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: "Horloge suivante" }));
      expect(gateway.send).toHaveBeenCalledWith({ type: "continue" });
    });

    it("retries or suspends after a failure (F-JEU-15)", () => {
      const { gateway } = renderResolution(revealedView());
      expect(
        screen.getByText(
          "Raté, mais le groupe gagne une bougie bonus pour la suite.",
        ),
      ).toBeInTheDocument();

      fireEvent.click(
        screen.getByRole("button", { name: "Mettre en suspens" }),
      );
      // Une décision sans retour se confirme.
      expect(gateway.send).not.toHaveBeenCalled();
      fireEvent.click(
        within(
          screen.getByRole("group", { name: "Mettre la partie en suspens ?" }),
        ).getByRole("button", { name: "Confirmer" }),
      );
      expect(gateway.send).toHaveBeenCalledWith({ type: "stop" });
    });

    it("retries, restarts the chapter or stops after a lost run (F-JEU-16)", () => {
      const { gateway } = renderResolution({
        ...revealedView(),
        phase: "runLost",
      });
      expect(
        screen.getByText(
          "Le groupe avait déjà toutes ses bougies bonus : la run est perdue.",
        ),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Retenter l'horloge" }),
      ).toBeInTheDocument();

      fireEvent.click(
        screen.getByRole("button", { name: "Recommencer le chapitre" }),
      );
      fireEvent.click(screen.getByRole("button", { name: "Confirmer" }));
      expect(gateway.send).toHaveBeenCalledWith({ type: "restartChapter" });

      fireEvent.click(
        screen.getByRole("button", { name: "Arrêter la partie" }),
      );
      fireEvent.click(screen.getByRole("button", { name: "Confirmer" }));
      expect(gateway.send).toHaveBeenCalledWith({ type: "stop" });
    });
  });
});
