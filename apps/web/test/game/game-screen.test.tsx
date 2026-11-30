import { screen } from "@testing-library/react";
import { createGame } from "@quarter-bells/game";
import { describe, expect, it } from "vitest";

import { GameScreen } from "../../src/game/game-screen";
import { GameGatewayProvider } from "../../src/gateway/game-gateway-provider";
import { createFakeGateway } from "../gateway/support";
import { renderWithTranslations } from "../render-with-translations";
import {
  clockWithRules,
  placementGame,
  resolvedGame,
  resolvedViewOf,
  setupFor,
  viewOf,
} from "./views";
import type { PlayerView } from "@quarter-bells/protocol";

function renderScreen(view?: PlayerView): void {
  renderWithTranslations(
    <GameGatewayProvider gateway={createFakeGateway(view)}>
      <GameScreen />
    </GameGatewayProvider>,
  );
}

const SETUP = setupFor(clockWithRules());

describe("GameScreen", () => {
  it("waits for the first view", () => {
    renderScreen();
    expect(screen.getByRole("status")).toHaveTextContent(
      "Chargement de la partie…",
    );
  });

  it("offers the settings in every phase", () => {
    renderScreen(viewOf(createGame(SETUP), "ana", "announcing"));
    expect(screen.getByText("Paramètres")).toBeInTheDocument();
  });

  it("shows the placement during the Placement", () => {
    renderScreen(viewOf(placementGame(SETUP), "ana", "placement"));
    expect(screen.getByText("À vous de poser, ana")).toBeInTheDocument();
  });

  it("shows the reveal at the Resolution", () => {
    renderScreen(resolvedViewOf(resolvedGame(SETUP), "ana"));
    expect(
      screen.getByRole("heading", { name: "Résolution de l'horloge 1" }),
    ).toBeInTheDocument();
  });

  it("shows the phase screen in the other phases", () => {
    renderScreen(viewOf(createGame(SETUP), "ana", "announcing"));
    expect(
      screen.getByRole("heading", { name: "Chapitre 1, horloge 1 sur 1" }),
    ).toBeInTheDocument();
  });
});
