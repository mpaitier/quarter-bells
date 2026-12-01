import { useId } from "react";
import { useIntl } from "react-intl";

import "../../game/outcome.css";

interface LocalEndScreenProps {
  /** Comment la partie s'est terminée. */
  readonly ending: "completed" | "ended";
  readonly onNewGame: () => void;
}

/**
 * Fin du mode local (issue #42) : le chapitre 1 est réussi, ou l'hôte a
 * arrêté. Le mode local ne joue que le chapitre 1 et ne garde pas les
 * parties ; la seule suite possible est une nouvelle partie.
 */
export function LocalEndScreen({ ending, onNewGame }: LocalEndScreenProps) {
  const intl = useIntl();
  const titleId = useId();
  return (
    <section className="local-end" aria-labelledby={titleId}>
      {/* Illustration provisoire (issue #56). */}
      <span
        className={"outcome__illustration local-end__illustration--" + ending}
        aria-hidden="true"
      >
        {intl.formatMessage({
          id:
            ending === "completed"
              ? "outcome.symbol.succeeded"
              : "outcome.symbol.runLost",
        })}
      </span>
      <h2 id={titleId}>
        {intl.formatMessage({ id: `local.end.${ending}.title` as const })}
      </h2>
      <p>{intl.formatMessage({ id: `local.end.${ending}.text` as const })}</p>
      <button
        type="button"
        // Seule action de l'écran : le focus y va.
        autoFocus
        onClick={onNewGame}
      >
        {intl.formatMessage({ id: "local.newGame" })}
      </button>
    </section>
  );
}
