import { useId } from "react";
import { FormattedMessage } from "react-intl";

import { useSettings } from "./use-settings";
import "./settings-panel.css";

/**
 * Paramètres du joueur, section du menu de l'écran de jeu : pour l'instant,
 * le guidage des poses.
 */
export function SettingsPanel() {
  const [{ guidance }, updateSettings] = useSettings();
  const titleId = useId();
  const guidanceId = useId();

  return (
    <section
      className="game-menu__section settings-panel"
      aria-labelledby={titleId}
    >
      <h3 id={titleId} className="game-menu__section-title">
        <FormattedMessage id="settings.title" />
      </h3>
      <div className="settings-panel__content">
        <label htmlFor={guidanceId}>
          <input
            id={guidanceId}
            type="checkbox"
            checked={guidance}
            onChange={(event) => {
              updateSettings({ guidance: event.target.checked });
            }}
          />
          <FormattedMessage id="settings.guidance" />
        </label>
        <p className="settings-panel__help">
          <FormattedMessage id="settings.guidance.help" />
        </p>
      </div>
    </section>
  );
}
