import type {
  PlacementView,
  PlayerView,
  ResolvedView,
} from "@quarter-bells/protocol";
import { FormattedMessage, useIntl } from "react-intl";

import { CandleTrack } from "../candles/candle-track";
import { ClockFace } from "../clock/clock-face";
import { useSendCommand } from "../gateway/use-game-gateway";
import { ConfirmButton } from "./confirm-button";
import "./outcome.css";
import { PhaseSteps } from "./phase-steps";
import { ReadyButton } from "./ready-button";
import { ReadyStatuses } from "./ready-statuses";
import { stepOf } from "./steps";
import "./game-screen.css";

interface PhaseScreenProps {
  readonly view: Exclude<PlayerView, PlacementView | ResolvedView>;
}

/**
 * Les phases sans cartes en main : annonce, Discussion, fin de chapitre et
 * fin de partie. La Pose et la Résolution ont leur propre écran.
 */
export function PhaseScreen({ view }: PhaseScreenProps) {
  const intl = useIntl();
  const send = useSendCommand();
  const isHost = view.viewer === view.host;
  const step = stepOf(view.phase);

  return (
    <div className="game-screen game-screen--phase">
      {step === undefined ? null : <PhaseSteps current={step} />}

      {view.phase === "announcing" ? (
        <Announcement view={view} />
      ) : (
        <h2 className="game-screen__phase-title">
          {intl.formatMessage(
            { id: `game.phase.${view.phase}` as const },
            {
              chapter: view.chapterNumber,
              position: view.clockIndex + 1,
              count: view.clockCount,
            },
          )}
        </h2>
      )}

      <div className="game-screen__actions">
        {view.phase === "announcing" && isHost ? (
          <button
            type="button"
            onClick={() => {
              send({ type: "endAnnouncement" });
            }}
          >
            <FormattedMessage id="game.action.endAnnouncement" />
          </button>
        ) : null}

        {view.phase === "chapterCompleted" ? (
          <ChapterCompleted chapter={view.chapterNumber} isHost={isHost} />
        ) : null}

        {view.phase === "discussion" || view.phase === "chapterCompleted" ? (
          <>
            <ReadyButton
              ready={view.readyPlayers.includes(view.viewer)}
              onToggle={(ready) => {
                send({ type: "setReady", ready });
              }}
            />
            <ReadyStatuses
              players={view.turnOrder}
              readyPlayers={view.readyPlayers}
            />
          </>
        ) : null}
      </div>

      <PhaseCandles view={view} />

      <div className="game-screen__clock">
        <ClockFace
          clock={view.clock}
          startSection={view.clock.defaultStartSection}
          placements={[]}
        />
      </div>
    </div>
  );
}

/**
 * Les bougies bonus du groupe autour de la Pose (F-JEU-14). Les bougies de
 * base ne sont connues qu'à la distribution : elles n'apparaissent que
 * pendant la Pose.
 */
function PhaseCandles({ view }: PhaseScreenProps) {
  const maxBonus = view.maxBonusCandles;
  switch (view.phase) {
    case "announcing":
    case "discussion":
      return <CandleTrack bonus={view.bonusCandles} maxBonus={maxBonus} />;
    case "chapterCompleted":
    case "completed":
    case "ended":
      return null;
  }
}

interface ChapterCompletedProps {
  readonly chapter: number;
  readonly isHost: boolean;
}

/**
 * Fin de chapitre (F-JEU-19) : félicitations, puis chacun se déclare prêt
 * pour le chapitre suivant. L'hôte peut aussi arrêter là.
 */
function ChapterCompleted({ chapter, isHost }: ChapterCompletedProps) {
  const intl = useIntl();
  const send = useSendCommand();
  return (
    <div className="outcome outcome--succeeded">
      {/* Illustration provisoire, comme après une épreuve (issue #56). */}
      <span className="outcome__illustration" aria-hidden="true">
        {intl.formatMessage({ id: "outcome.symbol.succeeded" })}
      </span>
      <p className="outcome__message">
        {intl.formatMessage(
          { id: "chapter.congrats" },
          { chapter, next: chapter + 1 },
        )}
      </p>
      {isHost ? (
        <ConfirmButton
          label={intl.formatMessage({ id: "game.action.stop" })}
          question={intl.formatMessage({ id: "confirm.stop" })}
          onConfirm={() => {
            send({ type: "stop" });
          }}
        />
      ) : null}
    </div>
  );
}

interface AnnouncementProps {
  readonly view: Extract<PlayerView, { readonly phase: "announcing" }>;
}

/**
 * Annonce du chapitre et de l'horloge (F-JEU-01) : deux lignes qui
 * apparaissent l'une après l'autre. Le titre lu par les lecteurs d'écran
 * est la phrase complète ; les deux lignes ne sont que l'affichage.
 */
function Announcement({ view }: AnnouncementProps) {
  const intl = useIntl();
  const values = {
    chapter: view.chapterNumber,
    position: view.clockIndex + 1,
    count: view.clockCount,
  };
  return (
    <h2
      className="game-screen__phase-title announcement"
      aria-label={intl.formatMessage({ id: "game.phase.announcing" }, values)}
    >
      <span className="announcement__chapter" aria-hidden="true">
        {intl.formatMessage({ id: "announcement.chapter" }, values)}
      </span>
      <span className="announcement__clock" aria-hidden="true">
        {intl.formatMessage({ id: "announcement.clock" }, values)}
      </span>
    </h2>
  );
}
