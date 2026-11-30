import type { PlayerId } from "@quarter-bells/rules";
import { useId, useState } from "react";
import { FormattedMessage, useIntl } from "react-intl";

import {
  assign,
  drawRandom,
  isComplete,
  remainingPlayers,
  startDraft,
} from "./turn-order-draft";
import "./turn-order.css";

interface TurnOrderPickerProps {
  readonly players: readonly PlayerId[];
  /** Tirage au hasard, dans [0, 1[. Injecté pour les tests. */
  readonly random: () => number;
  readonly onConfirm: (order: readonly PlayerId[]) => void;
}

/**
 * Choix de l'ordre de passage en début de partie (F-JEU-05, ADR 0020) :
 * rang par rang, on désigne un joueur ou on laisse le hasard choisir.
 * Indépendant du mode local, pour resservir dans la salle du J3.
 */
export function TurnOrderPicker({
  players,
  random,
  onConfirm,
}: TurnOrderPickerProps) {
  const intl = useIntl();
  const titleId = useId();
  const [draft, setDraft] = useState(() => startDraft(players));
  const complete = isComplete(draft);
  const rank = draft.order.length + 1;

  return (
    <section className="turn-order" aria-labelledby={titleId}>
      <h2 id={titleId}>
        <FormattedMessage id="turnOrder.title" />
      </h2>

      <ol className="turn-order__ranks">
        {players.map((_player, index) => {
          const player = draft.order[index];
          const current = index === draft.order.length;
          return (
            // Un rang par joueur, dans l'ordre : l'index est le rang.
            <li
              key={index}
              className={
                current
                  ? "turn-order__rank turn-order__rank--current"
                  : "turn-order__rank"
              }
              {...(current ? { "aria-current": "step" as const } : {})}
            >
              {player ?? intl.formatMessage({ id: "turnOrder.empty" })}
            </li>
          );
        })}
      </ol>

      {complete ? null : (
        <div
          className="turn-order__choices"
          role="group"
          aria-label={intl.formatMessage(
            { id: "turnOrder.question" },
            { rank },
          )}
        >
          <p className="turn-order__question">
            {intl.formatMessage({ id: "turnOrder.question" }, { rank })}
          </p>
          {remainingPlayers(draft).map((player) => (
            <button
              key={player}
              type="button"
              onClick={() => {
                setDraft((current) => assign(current, player));
              }}
            >
              {player}
            </button>
          ))}
          <button
            type="button"
            className="turn-order__random"
            aria-label={intl.formatMessage({ id: "turnOrder.random" })}
            title={intl.formatMessage({ id: "turnOrder.random" })}
            onClick={() => {
              setDraft((current) => drawRandom(current, random));
            }}
          >
            <span aria-hidden="true">
              <FormattedMessage id="turnOrder.randomSymbol" />
            </span>
          </button>
        </div>
      )}

      <div className="turn-order__actions">
        <button
          type="button"
          disabled={draft.order.length === 0}
          onClick={() => {
            setDraft(startDraft(players));
          }}
        >
          <FormattedMessage id="turnOrder.restart" />
        </button>
        <button
          type="button"
          disabled={!complete}
          onClick={() => {
            onConfirm(draft.order);
          }}
        >
          <FormattedMessage id="turnOrder.confirm" />
        </button>
      </div>
    </section>
  );
}
