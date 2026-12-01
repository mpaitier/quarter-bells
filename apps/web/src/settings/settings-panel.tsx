import { useId } from "react";
import { FormattedMessage, useIntl } from "react-intl";

import { useSettings } from "./use-settings";
import "./settings-panel.css";

/** Raccourcis de la Pose, dans l'ordre où le joueur s'en sert. */
const KEYBOARD_COMMANDS = [
  {
    keys: ["settings.key.tab", "settings.key.shiftTab"],
    action: "settings.keyboard.move",
  },
  {
    keys: ["settings.key.enter", "settings.key.space"],
    action: "settings.keyboard.select",
  },
  { keys: ["settings.key.escape"], action: "settings.keyboard.cancel" },
] as const;

/**
 * Paramètres du joueur, section du menu de l'écran de jeu : le guidage des
 * poses, et l'aide des commandes au clavier.
 */
export function SettingsPanel() {
  const intl = useIntl();
  const [{ guidance }, updateSettings] = useSettings();
  const titleId = useId();
  const guidanceId = useId();
  const keyboardTitleId = useId();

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

        <h4 id={keyboardTitleId} className="settings-panel__title">
          <FormattedMessage id="settings.keyboard.title" />
        </h4>
        <dl className="settings-panel__keys" aria-labelledby={keyboardTitleId}>
          {KEYBOARD_COMMANDS.map(({ keys, action }) => (
            <div key={action}>
              <dt>
                {keys.map((key, position) => (
                  <span key={key}>
                    {position === 0
                      ? null
                      : intl.formatMessage({ id: "settings.key.or" })}
                    <kbd>{intl.formatMessage({ id: key })}</kbd>
                  </span>
                ))}
              </dt>
              <dd>{intl.formatMessage({ id: action })}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
