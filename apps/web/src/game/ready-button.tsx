import { useIntl } from "react-intl";

import "./ready.css";

interface ReadyButtonProps {
  readonly ready: boolean;
  readonly onToggle: (ready: boolean) => void;
}

/**
 * Le bouton « Prêt » de la Discussion (F-JEU-04) : rouge « Prêt ? » tant que
 * le joueur réfléchit, vert « Prêt ! » une fois prêt. Un symbole double la
 * couleur (NF-ACC-01). Son nom reste le même, l'état passe par
 * aria-pressed : un lecteur d'écran annonce un seul bouton qui bascule.
 */
export function ReadyButton({ ready, onToggle }: ReadyButtonProps) {
  const intl = useIntl();
  return (
    <button
      type="button"
      className={ready ? "ready-button ready-button--ready" : "ready-button"}
      aria-pressed={ready}
      aria-label={intl.formatMessage({ id: "game.action.ready" })}
      onClick={() => {
        onToggle(!ready);
      }}
    >
      <span className="ready-button__symbol" aria-hidden="true">
        {intl.formatMessage({
          id: ready ? "ready.symbol.ready" : "ready.symbol.waiting",
        })}
      </span>
      <span aria-hidden="true">
        {intl.formatMessage({
          id: ready ? "ready.label.ready" : "ready.label.waiting",
        })}
      </span>
    </button>
  );
}
