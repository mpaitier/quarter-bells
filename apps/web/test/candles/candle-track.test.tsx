import { screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { CandleTrack } from "../../src/candles/candle-track";
import { renderWithTranslations } from "../render-with-translations";

/** Fait croire au navigateur que l'utilisateur accepte ou non les animations. */
function stubMotion(reduce: boolean) {
  vi.stubGlobal(
    "matchMedia",
    vi.fn((query: string) => ({
      matches: reduce && query === "(prefers-reduced-motion: reduce)",
    })),
  );
}

describe("CandleTrack", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("tells lit, spent and empty candles apart", () => {
    const { container } = renderWithTranslations(
      <CandleTrack base={2} bonus={1} spent={1} maxBonus={2} />,
    );

    expect(container.querySelectorAll(".candle-icon--lit")).toHaveLength(2);
    expect(container.querySelectorAll(".candle-icon--spent")).toHaveLength(1);
    expect(container.querySelectorAll(".candle-icon__strike")).toHaveLength(1);
    expect(container.querySelectorAll(".candle-icon--empty")).toHaveLength(1);
    expect(
      screen.getByText("2 bougies disponibles sur 3, dont 1 bonus"),
    ).toBeInTheDocument();
  });

  it("says how many bonus candles the group has before the deal", () => {
    renderWithTranslations(<CandleTrack bonus={1} maxBonus={3} />);
    expect(screen.getByText("1 bougie bonus sur 3")).toBeInTheDocument();
  });

  it("shows nothing without any candle to draw", () => {
    const { container } = renderWithTranslations(
      <CandleTrack bonus={0} maxBonus={0} />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("brings the gained bonus candle from the center of the screen", () => {
    stubMotion(false);
    const cancel = vi.fn();
    const animate = vi.fn(() => ({ cancel }));
    Object.defineProperty(HTMLElement.prototype, "animate", {
      configurable: true,
      value: animate,
    });

    const { container, unmount } = renderWithTranslations(
      <CandleTrack bonus={2} maxBonus={3} gainedBonus />,
    );

    expect(
      screen.getByText("Bougie bonus gagnée : 2 sur 3"),
    ).toBeInTheDocument();
    expect(animate).toHaveBeenCalledOnce();
    expect(animate.mock.contexts[0]).toBe(
      container.querySelectorAll(".candle-track__slot")[1],
    );
    unmount();
    expect(cancel).toHaveBeenCalledOnce();
  });

  it("does not move when the system asks for reduced motion", () => {
    stubMotion(true);
    const animate = vi.fn();
    Object.defineProperty(HTMLElement.prototype, "animate", {
      configurable: true,
      value: animate,
    });

    renderWithTranslations(<CandleTrack bonus={1} maxBonus={3} gainedBonus />);

    expect(animate).not.toHaveBeenCalled();
  });
});
