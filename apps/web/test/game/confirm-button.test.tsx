import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ConfirmButton } from "../../src/game/confirm-button";
import { renderWithTranslations } from "../render-with-translations";

function renderButton() {
  const onConfirm = vi.fn();
  renderWithTranslations(
    <ConfirmButton
      label="Arrêter la partie"
      question="Arrêter la partie ?"
      onConfirm={onConfirm}
    />,
  );
  return onConfirm;
}

describe("ConfirmButton", () => {
  it("asks before acting, with the focus on the answer", () => {
    const onConfirm = renderButton();
    fireEvent.click(screen.getByRole("button", { name: "Arrêter la partie" }));

    expect(onConfirm).not.toHaveBeenCalled();
    expect(
      screen.getByRole("group", { name: "Arrêter la partie ?" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Confirmer" })).toHaveFocus();

    fireEvent.click(screen.getByRole("button", { name: "Confirmer" }));
    expect(onConfirm).toHaveBeenCalledOnce();
  });

  it("goes back to the button when cancelled", () => {
    const onConfirm = renderButton();
    fireEvent.click(screen.getByRole("button", { name: "Arrêter la partie" }));
    fireEvent.click(screen.getByRole("button", { name: "Annuler" }));

    expect(onConfirm).not.toHaveBeenCalled();
    expect(
      screen.getByRole("button", { name: "Arrêter la partie" }),
    ).toBeInTheDocument();
  });
});
