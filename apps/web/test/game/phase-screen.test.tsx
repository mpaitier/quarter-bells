import type { PlayerView } from "@quarter-bells/protocol";
import { fireEvent, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PhaseScreen } from "../../src/game/phase-screen";
import { GameGatewayProvider } from "../../src/gateway/game-gateway-provider";
import { createFakeGateway, type FakeGateway } from "../gateway/support";
import { renderWithTranslations } from "../render-with-translations";
import { createGame, type Game } from "@quarter-bells/game";

import {
  clockWithRules,
  placementGame,
  play,
  resolvedViewOf,
  setupFor,
  viewOf,
} from "./views";

const SETUP = setupFor(clockWithRules());

function renderPhase(
  view: Exclude<PlayerView, { readonly phase: "placement" }>,
): FakeGateway {
  const gateway = createFakeGateway(view);
  renderWithTranslations(
    <GameGatewayProvider gateway={gateway}>
      <PhaseScreen view={view} />
    </GameGatewayProvider>,
  );
  return gateway;
}

/** Une épreuve jouée jusqu'au bout, toujours sur la section 0. */
function resolvedGame(): Game {
  let game = placementGame(SETUP);
  while (game.phase === "placement") {
    const player =
      game.setup.turnOrder[
        game.trial.placements.length % game.setup.turnOrder.length
      ] ?? "";
    const seat = game.trial.seats.find((s) => s.player === player);
    const card = seat?.hand[0];
    if (card === undefined) {
      throw new Error("No card");
    }
    game = play(game, {
      type: "placeCard",
      player,
      cardId: card.id,
      sectionIndex: 0,
      faceUp: false,
    });
  }
  return game;
}

describe("PhaseScreen", () => {
  it("lets the host end the announcement", () => {
    const gateway = renderPhase(viewOf(createGame(SETUP), "ana", "announcing"));
    expect(
      screen.getByRole("heading", { name: "Chapitre 1, horloge 1 sur 1" }),
    ).toHaveTextContent("Chapitre 1Horloge 1 / 1");
    expect(
      within(
        screen.getByRole("list", { name: "Phases de l'épreuve" }),
      ).getByText("Annonce"),
    ).toHaveAttribute("aria-current", "step");
    expect(
      screen.getByRole("group", { name: "Aucune bougie bonus sur 3" }),
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Passer à la discussion" }),
    );

    expect(gateway.send).toHaveBeenCalledWith({ type: "endAnnouncement" });
  });

  it("gives no host action to the other players", () => {
    renderPhase(viewOf(createGame(SETUP), "ben", "announcing"));
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("lets a player declare themselves ready, then not ready", () => {
    const discussion = play(createGame(SETUP), {
      type: "endAnnouncement",
      player: "ana",
    });
    const gateway = renderPhase(viewOf(discussion, "ben", "discussion"));
    const button = screen.getByRole("button", { name: "Je suis prêt" });
    expect(button).toHaveTextContent("✕Prêt ?");
    expect(
      within(screen.getByRole("list", { name: "Statut des joueurs" }))
        .getAllByRole("listitem")
        .map((status) => status.textContent),
    ).toEqual(["✕ana réfléchit", "✕ben réfléchit"]);
    // F-JEU-03 : pendant la Discussion, aucune carte n'est montrée.
    expect(
      screen.queryAllByRole("img", { name: /^(Instant|Éternité)/ }),
    ).toHaveLength(0);

    fireEvent.click(button);
    expect(gateway.send).toHaveBeenCalledWith({
      type: "setReady",
      ready: true,
    });

    const ready = play(discussion, {
      type: "setReady",
      player: "ben",
      ready: true,
    });
    renderPhase(viewOf(ready, "ben", "discussion"));
    const buttons = screen.getAllByRole("button", { name: "Je suis prêt" });
    expect(buttons.at(-1)).toHaveAttribute("aria-pressed", "true");
    expect(buttons.at(-1)).toHaveTextContent("✓Prêt !");
    expect(screen.getByText("ben est prêt")).toBeInTheDocument();
  });

  it("shows the revealed cards and lets the host retry a failed clock", () => {
    const view = resolvedViewOf(resolvedGame(), "ana");
    const gateway = renderPhase({ ...view, phase: "failed" });

    expect(screen.getAllByRole("img", { name: /face visible$/ })).toHaveLength(
      12,
    );
    expect(
      screen.getAllByRole("img", { name: /^Somme de la section/ }),
    ).toHaveLength(6);
    expect(
      screen.getByRole("group", { name: "Bougie bonus gagnée : 1 sur 3" }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Retenter l'horloge" }));
    expect(gateway.send).toHaveBeenCalledWith({ type: "retry" });
  });

  it("explains why the clock failed", () => {
    // Toutes les cartes sur la section de 12 h : les cinq autres sont vides.
    const view = resolvedViewOf(resolvedGame(), "ana");
    renderPhase({ ...view, phase: "failed" });

    const reasons = within(
      screen.getByRole("region", { name: "Pourquoi l'horloge a échoué" }),
    ).getAllByRole("listitem");
    expect(reasons).toHaveLength(view.trial.resolution.violations.length);
    // Section par section, dans l'ordre de révélation : d'abord la section
    // de départ, trop pleine, puis les sections vides en tournant.
    expect(reasons[0]).toHaveTextContent(
      "Section de 12 h : elle vaut 80, plus que le maximum de 24.",
    );
    expect(reasons[1]).toHaveTextContent(
      "Section de 2 h : il faut au moins 1 carte, il y en a 0.",
    );
    expect(reasons.at(-1)).toHaveTextContent(/^Section de 10 h/);
  });

  it("gives no reason when the clock succeeded", () => {
    const view = resolvedViewOf(resolvedGame(), "ana");
    renderPhase({
      ...view,
      phase: "succeeded",
      trial: {
        ...view.trial,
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
  });

  it("lets the host go on after a success", () => {
    const view = resolvedViewOf(resolvedGame(), "ana");
    const gateway = renderPhase({ ...view, phase: "succeeded" });

    fireEvent.click(screen.getByRole("button", { name: "Horloge suivante" }));
    expect(gateway.send).toHaveBeenCalledWith({ type: "continue" });
  });

  it("keeps the bonus candles of the trial after a success", () => {
    const view = resolvedViewOf(resolvedGame(), "ana");
    renderPhase({
      ...view,
      phase: "succeeded",
      trial: {
        ...view.trial,
        candles: { ...view.trial.candles, bonus: 2 },
        bonusCandlesAfter: 0,
      },
    });
    expect(
      screen.getByRole("group", { name: "2 bougies bonus sur 3" }),
    ).toBeInTheDocument();
  });

  it("titles the end of the game", () => {
    const view = viewOf(createGame(SETUP), "ana", "announcing");
    renderPhase({ ...view, phase: "completed" });
    expect(
      screen.getByRole("heading", {
        name: "Partie terminée : toutes les horloges sont réussies",
      }),
    ).toBeInTheDocument();
  });
});
