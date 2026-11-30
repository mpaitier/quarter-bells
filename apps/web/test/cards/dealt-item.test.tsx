import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { DealContext } from "../../src/cards/deal-context";
import { DealtItem } from "../../src/cards/dealt-item";

const DECK = { left: 0, top: 0, width: 40, height: 60 } as DOMRect;

function stubAnimate() {
  const cancel = vi.fn();
  const animate = vi.fn(() => ({ cancel }));
  Object.defineProperty(HTMLElement.prototype, "animate", {
    configurable: true,
    value: animate,
  });
  return { animate, cancel };
}

function renderItem(dealt: boolean, origin: () => DOMRect | undefined) {
  const tree = (isDealt: boolean) => (
    <DealContext value={{ origin }}>
      <ul>
        <DealtItem dealt={isDealt}>
          <span />
        </DealtItem>
      </ul>
    </DealContext>
  );
  const result = render(tree(dealt));
  return {
    ...result,
    deal: () => {
      result.rerender(tree(true));
    },
  };
}

describe("DealtItem", () => {
  afterEach(() => {
    Reflect.deleteProperty(HTMLElement.prototype, "animate");
  });

  it("keeps the place of a card not dealt yet", () => {
    const { container } = renderItem(false, () => DECK);
    expect(container.querySelector("li")).toHaveClass("hand__slot--undealt");
  });

  it("flies from the deck when the card is dealt", () => {
    const { animate, cancel } = stubAnimate();
    const { container, deal, unmount } = renderItem(false, () => DECK);
    expect(animate).not.toHaveBeenCalled();

    deal();

    expect(container.querySelector("li")).not.toHaveClass(
      "hand__slot--undealt",
    );
    expect(animate).toHaveBeenCalledOnce();
    unmount();
    expect(cancel).toHaveBeenCalledOnce();
  });

  it("does not move without a deck to fly from", () => {
    const { animate } = stubAnimate();
    const { deal } = renderItem(false, () => undefined);
    deal();
    expect(animate).not.toHaveBeenCalled();
  });

  it("does not move in a browser without animations", () => {
    const { deal } = renderItem(false, () => DECK);
    expect(() => {
      deal();
    }).not.toThrow();
  });
});
