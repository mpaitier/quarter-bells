import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SettingsContext } from "../../src/settings/settings-context";
import { SettingsPanel } from "../../src/settings/settings-panel";
import { createSettingsStore } from "../../src/settings/settings-store";
import { renderWithTranslations } from "../render-with-translations";

function renderPanel() {
  const store = createSettingsStore(undefined);
  renderWithTranslations(
    <SettingsContext value={store}>
      <SettingsPanel />
    </SettingsContext>,
  );
  return store;
}

describe("SettingsPanel", () => {
  it("is a section of the menu, named after its title", () => {
    renderPanel();
    expect(screen.getByRole("region", { name: "Paramètres" })).toHaveClass(
      "game-menu__section",
    );
  });

  it("turns the guidance off and on", () => {
    const store = renderPanel();
    const guidance = screen.getByRole("checkbox", {
      name: "Guidage des poses",
    });
    expect(guidance).toBeChecked();

    fireEvent.click(guidance);
    expect(store.getSettings().guidance).toBe(false);

    fireEvent.click(guidance);
    expect(store.getSettings().guidance).toBe(true);
  });
});
