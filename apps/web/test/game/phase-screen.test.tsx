import type {
  PlacementView,
  PlayerView,
  ResolvedView,
} from "@quarter-bells/protocol";
import { fireEvent, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PhaseScreen } from "../../src/game/phase-screen";
import { GameGatewayProvider } from "../../src/gateway/game-gateway-provider";
import { createFakeGateway, type FakeGateway } from "../gateway/support";
import { renderWithTranslations } from "../render-with-translations";
import { createGame } from "@quarter-bells/game";

import { clockWithRules, play, setupFor, viewOf } from "./views";

const SETUP = setupFor(clockWithRules());

function renderPhase(
  view: Exclude<PlayerView, PlacementView | ResolvedView>,
): FakeGateway {
  const gateway = createFakeGateway(view);
  renderWithTranslations(
    <GameGatewayProvider gateway={gateway}>
      <PhaseScreen view={view} />
    </GameGatewayProvider>,
  );
  return gateway;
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
