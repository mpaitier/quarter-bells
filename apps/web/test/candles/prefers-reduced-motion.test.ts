import { afterEach, describe, expect, it, vi } from "vitest";

import { prefersReducedMotion } from "../../src/candles/prefers-reduced-motion";

describe("prefersReducedMotion", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("follows the system preference", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    expect(prefersReducedMotion()).toBe(false);
  });

  // Sans matchMedia, mieux vaut une animation manquée qu'imposée.
  it("assumes reduced motion when the browser cannot tell", () => {
    vi.stubGlobal("matchMedia", undefined);
    expect(prefersReducedMotion()).toBe(true);
  });
});
