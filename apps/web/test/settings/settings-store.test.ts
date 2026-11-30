import { describe, expect, it, vi } from "vitest";

import {
  DEFAULT_SETTINGS,
  SETTINGS_STORAGE_KEY,
  browserStorage,
  createSettingsStore,
  type SettingsStorage,
} from "../../src/settings/settings-store";

/** Stockage en mémoire, comme localStorage. */
function memoryStorage(
  initial: Record<string, string> = {},
): SettingsStorage & {
  readonly items: Map<string, string>;
} {
  const items = new Map(Object.entries(initial));
  return {
    items,
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => {
      items.set(key, value);
    },
  };
}

/** Stockage qui échoue à chaque appel : navigation privée, quota dépassé. */
const BROKEN_STORAGE: SettingsStorage = {
  getItem: () => {
    throw new Error("SecurityError");
  },
  setItem: () => {
    throw new Error("QuotaExceededError");
  },
};

describe("createSettingsStore", () => {
  it("starts with the default settings when nothing is stored", () => {
    expect(createSettingsStore(memoryStorage()).getSettings()).toEqual(
      DEFAULT_SETTINGS,
    );
  });

  it("reads the stored settings", () => {
    const storage = memoryStorage({
      [SETTINGS_STORAGE_KEY]: JSON.stringify({ guidance: false }),
    });
    expect(createSettingsStore(storage).getSettings()).toEqual({
      guidance: false,
    });
  });

  it.each([
    ["broken JSON", "{guidance:"],
    ["a value of the wrong type", JSON.stringify({ guidance: "no" })],
    ["something else than an object", JSON.stringify(42)],
    ["an object without the setting", JSON.stringify({ theme: "dark" })],
  ])("falls back to the defaults on %s", (_, raw) => {
    const storage = memoryStorage({ [SETTINGS_STORAGE_KEY]: raw });
    expect(createSettingsStore(storage).getSettings()).toEqual(
      DEFAULT_SETTINGS,
    );
  });

  it("saves a change and tells the subscribers", () => {
    const storage = memoryStorage();
    const store = createSettingsStore(storage);
    const listener = vi.fn();
    store.subscribe(listener);

    store.update({ guidance: false });

    expect(store.getSettings()).toEqual({ guidance: false });
    expect(JSON.parse(storage.items.get(SETTINGS_STORAGE_KEY) ?? "")).toEqual({
      guidance: false,
    });
    expect(listener).toHaveBeenCalledOnce();
  });

  it("stops telling a subscriber that has left", () => {
    const store = createSettingsStore(memoryStorage());
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);

    unsubscribe();
    store.update({ guidance: false });

    expect(listener).not.toHaveBeenCalled();
  });

  // Un réglage perdu ne doit jamais empêcher de jouer.
  it("keeps working when the storage fails", () => {
    const store = createSettingsStore(BROKEN_STORAGE);
    expect(store.getSettings()).toEqual(DEFAULT_SETTINGS);
    expect(() => {
      store.update({ guidance: false });
    }).not.toThrow();
    expect(store.getSettings()).toEqual({ guidance: false });
  });

  it("keeps working without any storage", () => {
    const store = createSettingsStore(undefined);
    store.update({ guidance: false });
    expect(store.getSettings()).toEqual({ guidance: false });
  });
});

describe("browserStorage", () => {
  it("gives the localStorage of the browser", () => {
    expect(browserStorage()).toBe(globalThis.localStorage);
  });

  it("gives nothing when reading localStorage throws", () => {
    const spy = vi
      .spyOn(globalThis, "localStorage", "get")
      .mockImplementation(() => {
        throw new Error("SecurityError");
      });
    expect(browserStorage()).toBeUndefined();
    spy.mockRestore();
  });
});
