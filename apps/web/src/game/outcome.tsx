import type { ResolvedView } from "@quarter-bells/protocol";
import { useIntl } from "react-intl";

import { useSendCommand } from "../gateway/use-game-gateway";
import { ConfirmButton } from "./confirm-button";
import "./outcome.css";

interface OutcomeProps {
  readonly view: ResolvedView;
}

/**
 * Après la révélation : ce que l'issue veut dire pour le groupe, puis la
 * décision de l'hôte (F-JEU-14 à F-JEU-16). Les autres joueurs voient qui
 * décide. Simplification du mode local : retenter et recommencer sont
 * gratuits, les jetons de relance attendent le J4.
 */
export function Outcome({ view }: OutcomeProps) {
  const intl = useIntl();
  const isHost = view.viewer === view.host;
  return (
    <div className={"outcome outcome--" + view.phase}>
      {/* Illustration provisoire : les dessins de l'issue #56 la
          remplaceront. */}
      <span className="outcome__illustration" aria-hidden="true">
        {intl.formatMessage({ id: `outcome.symbol.${view.phase}` as const })}
      </span>
      <p className="outcome__message">
        {intl.formatMessage({ id: `outcome.${view.phase}` as const })}
      </p>
      <div className="outcome__decisions">
        {isHost ? (
          <HostDecisions view={view} />
        ) : (
          <p className="outcome__waiting">
            {intl.formatMessage({ id: "outcome.waiting" }, { host: view.host })}
          </p>
        )}
      </div>
    </div>
  );
}

/** Les choix de l'hôte, selon l'issue de l'épreuve. */
function HostDecisions({ view }: OutcomeProps) {
  const intl = useIntl();
  const send = useSendCommand();
  const lastClock = view.clockIndex + 1 === view.clockCount;
  const retry = (
    <button
      type="button"
      onClick={() => {
        send({ type: "retry" });
      }}
    >
      {intl.formatMessage({ id: "game.action.retry" })}
    </button>
  );

  switch (view.phase) {
    case "succeeded":
      return (
        <button
          type="button"
          onClick={() => {
            send({ type: "continue" });
          }}
        >
          {intl.formatMessage({
            id: lastClock
              ? "game.action.finishChapter"
              : "game.action.continue",
          })}
        </button>
      );
    case "failed":
      // F-JEU-15 : retenter, ou mettre l'horloge de côté.
      return (
        <>
          {retry}
          <ConfirmButton
            label={intl.formatMessage({ id: "game.action.suspend" })}
            question={intl.formatMessage({ id: "confirm.suspend" })}
            onConfirm={() => {
              send({ type: "stop" });
            }}
          />
        </>
      );
    case "runLost":
      // F-JEU-16 : retenter, recommencer le chapitre ou arrêter.
      return (
        <>
          {retry}
          <ConfirmButton
            label={intl.formatMessage({ id: "game.action.restartChapter" })}
            question={intl.formatMessage(
              { id: "confirm.restartChapter" },
              { chapter: view.chapterNumber },
            )}
            onConfirm={() => {
              send({ type: "restartChapter" });
            }}
          />
          <ConfirmButton
            label={intl.formatMessage({ id: "game.action.stop" })}
            question={intl.formatMessage({ id: "confirm.stop" })}
            onConfirm={() => {
              send({ type: "stop" });
            }}
          />
        </>
      );
  }
}
