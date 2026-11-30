import type { PlayerId } from "@quarter-bells/rules";
import { useIntl } from "react-intl";

import "./ready.css";

interface ReadyStatusesProps {
  /** Tous les joueurs, dans l'ordre de passage. */
  readonly players: readonly PlayerId[];
  readonly readyPlayers: readonly PlayerId[];
}

/**
 * Le statut de chaque joueur pendant la Discussion (F-JEU-04) : prêt ou
 * non, avec le même symbole et la même couleur que le bouton « Prêt ».
 */
export function ReadyStatuses({ players, readyPlayers }: ReadyStatusesProps) {
  const intl = useIntl();
  return (
    <ul
      className="ready-statuses"
      aria-label={intl.formatMessage({ id: "ready.statuses" })}
    >
      {players.map((player) => {
        const ready = readyPlayers.includes(player);
        return (
          <li
            key={player}
            className={
              ready ? "ready-status ready-status--ready" : "ready-status"
            }
          >
            <span className="ready-status__symbol" aria-hidden="true">
              {intl.formatMessage({
                id: ready ? "ready.symbol.ready" : "ready.symbol.waiting",
              })}
            </span>
            {intl.formatMessage(
              { id: ready ? "ready.status.ready" : "ready.status.waiting" },
              { player },
            )}
          </li>
        );
      })}
    </ul>
  );
}
