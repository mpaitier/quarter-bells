import { fireEvent, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { TurnOrderPicker } from "../../src/turn-order/turn-order-picker";
import { renderWithTranslations } from "../render-with-translations";

function renderPicker(random = () => 0) {
  const onConfirm = vi.fn();
  renderWithTranslations(
    <TurnOrderPicker
      players={["ana", "ben", "cleo"]}
      random={random}
      onConfirm={onConfirm}
    />,
  );
  return onConfirm;
}

const ranks = () => within(screen.getByRole("list")).getAllByRole("listitem");

describe("TurnOrderPicker", () => {
  it("asks who plays first, rank by rank", () => {
    renderPicker();
    expect(
      screen.getByRole("group", { name: "Qui joue en 1er ?" }),
    ).toBeInTheDocument();
    expect(ranks()[0]).toHaveAttribute("aria-current", "step");

    fireEvent.click(screen.getByRole("button", { name: "ben" }));

    expect(ranks()[0]).toHaveTextContent("ben");
    expect(
      screen.getByRole("group", { name: "Qui joue en 2e ?" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "ben" }),
    ).not.toBeInTheDocument();
  });

  it("lets chance pick a player", () => {
    renderPicker(() => 0.99);
    fireEvent.click(screen.getByRole("button", { name: "Tirer au hasard" }));
    expect(ranks()[0]).toHaveTextContent("cleo");
  });

  it("starts the game once every rank is given", () => {
    const onConfirm = renderPicker();
    const confirm = screen.getByRole("button", { name: "Commencer la partie" });
    expect(confirm).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: "cleo" }));
    fireEvent.click(screen.getByRole("button", { name: "ana" }));

    expect(
      screen.queryByRole("group", { name: /^Qui joue en/ }),
    ).not.toBeInTheDocument();
    fireEvent.click(confirm);
    expect(onConfirm).toHaveBeenCalledWith(["cleo", "ana", "ben"]);
  });

  it("starts the choice over", () => {
    renderPicker();
    const restart = screen.getByRole("button", { name: "Recommencer" });
    expect(restart).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: "ben" }));
    fireEvent.click(restart);

    expect(ranks()[0]).toHaveTextContent("—");
    expect(restart).toBeDisabled();
  });
});
