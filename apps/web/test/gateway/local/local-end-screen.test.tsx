import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { LocalEndScreen } from "../../../src/gateway/local/local-end-screen";
import { renderWithTranslations } from "../../render-with-translations";

describe("LocalEndScreen", () => {
  it("celebrates the end of chapter 1 and offers a new game", () => {
    const onNewGame = vi.fn();
    renderWithTranslations(
      <LocalEndScreen ending="completed" onNewGame={onNewGame} />,
    );

    expect(
      screen.getByRole("region", { name: "Chapitre 1 réussi" }),
    ).toBeInTheDocument();
    const newGame = screen.getByRole("button", { name: "Nouvelle partie" });
    expect(newGame).toHaveFocus();
    fireEvent.click(newGame);
    expect(onNewGame).toHaveBeenCalledOnce();
  });

  it("says that a stopped game is not kept", () => {
    renderWithTranslations(
      <LocalEndScreen ending="ended" onNewGame={vi.fn()} />,
    );
    expect(
      screen.getByRole("region", { name: "Partie arrêtée" }),
    ).toHaveTextContent("Le mode local ne garde pas les parties");
  });
});
