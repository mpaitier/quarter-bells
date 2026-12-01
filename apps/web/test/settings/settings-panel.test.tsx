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

  it("lists the keyboard commands of the placement", () => {
    renderPanel();
    const title = screen.getByRole("heading", {
      name: "Commandes au clavier",
    });
    const commands = document.querySelector(`[aria-labelledby="${title.id}"]`);

    expect(
      [...(commands?.querySelectorAll("dt") ?? [])].map(
        (term) => term.textContent,
      ),
    ).toEqual(["Tab ou Maj + Tab", "Entrée ou Espace", "Échap"]);
    expect(
      [...(commands?.querySelectorAll("dd") ?? [])].map(
        (definition) => definition.textContent,
      ),
    ).toEqual([
      "Passer d'une carte ou d'une section à l'autre (la main d'abord, puis l'horloge)",
      "Choisir la carte, puis la poser sur la section",
      "Annuler la sélection",
    ]);
  });
});
