import type {
  PlacedCard,
  PlayerView,
  ResolvedTrialView,
} from "@quarter-bells/protocol";
import { useId } from "react";
import { FormattedMessage, useIntl } from "react-intl";

import { CandleTrack } from "../candles/candle-track";
import { ClockFace, type SectionSum } from "../clock/clock-face";
import { violatedRules } from "../clock/violated-rules";
import { useSendCommand } from "../gateway/use-game-gateway";
import { describeFailure } from "./failure-text";
import { PhaseSteps } from "./phase-steps";
import { stepOf } from "./steps";
import "./game-screen.css";

interface PhaseScreenProps {
  readonly view: Exclude<PlayerView, { readonly phase: "placement" }>;
}

/**
 * Les phases autour de la Pose, en version provisoire : de quoi enchaîner
 * les épreuves en local. L'annonce, la Discussion, la Résolution animée et
 * les écrans de fin auront leurs propres issues ; ce composant leur laissera
 * la place.
 */
export function PhaseScreen({ view }: PhaseScreenProps) {
  const intl = useIntl();
  const send = useSendCommand();
  const isHost = view.viewer === view.host;
  const resolution = "trial" in view ? view.trial.resolution : undefined;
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

        {view.phase === "discussion" || view.phase === "chapterCompleted" ? (
          <ReadyButton
            ready={view.readyPlayers.includes(view.viewer)}
            readyCount={view.readyPlayers.length}
            playerCount={view.turnOrder.length}
            onToggle={(ready) => {
              send({ type: "setReady", ready });
            }}
          />
        ) : null}

        {view.phase === "succeeded" && isHost ? (
          <button
            type="button"
            onClick={() => {
              send({ type: "continue" });
            }}
          >
            <FormattedMessage id="game.action.continue" />
          </button>
        ) : null}

        {(view.phase === "failed" || view.phase === "runLost") && isHost ? (
          // Mode local : seul « retenter » est proposé (roadmap.md).
          <button
            type="button"
            onClick={() => {
              send({ type: "retry" });
            }}
          >
            <FormattedMessage id="game.action.retry" />
          </button>
        ) : null}
      </div>

      <PhaseCandles view={view} />

      {resolution === undefined || resolution.succeeded ? null : (
        <FailureReasons resolution={resolution} />
      )}

      <div className="game-screen__clock">
        <ClockFace
          clock={view.clock}
          startSection={
            "trial" in view
              ? view.trial.startSection
              : view.clock.defaultStartSection
          }
          placements={resolution === undefined ? [] : revealed(resolution)}
          {...(resolution === undefined
            ? {}
            : {
                sectionSums: sumsOf(resolution),
                highlightedRules: violatedRules(
                  view.clock,
                  resolution.violations,
                ),
              })}
        />
      </div>
    </div>
  );
}

/**
 * Toutes les cartes, révélées à la Résolution : chacune est montrée face
 * visible, avec sa valeur.
 */
function revealed(
  resolution: ResolvedTrialView["resolution"],
): readonly PlacedCard[] {
  return resolution.sections.flatMap((section) =>
    section.placements.map((placed) => ({
      sectionIndex: placed.sectionIndex,
      player: placed.player,
      faceUp: true,
      card: { family: placed.card.family, value: placed.card.value },
    })),
  );
}

/** Somme et ordre de chaque section, tels que la Résolution les a calculés. */
function sumsOf(
  resolution: ResolvedTrialView["resolution"],
): ReadonlyMap<number, SectionSum> {
  return new Map(
    resolution.sections.map((section) => [
      section.section,
      { value: section.value, ascending: section.ascending },
    ]),
  );
}

/**
 * Les bougies bonus du groupe autour de la Pose (F-JEU-14). Les bougies de
 * base ne sont connues qu'à la distribution : elles n'apparaissent que
 * pendant la Pose. À la Résolution, une bougie gagnée arrive en grand.
 */
function PhaseCandles({ view }: PhaseScreenProps) {
  const maxBonus = view.maxBonusCandles;
  switch (view.phase) {
    case "announcing":
    case "discussion":
      return <CandleTrack bonus={view.bonusCandles} maxBonus={maxBonus} />;
    case "succeeded":
    case "failed":
    case "runLost": {
      // Après une réussite, les bonus sont remis à zéro à l'horloge
      // suivante : on montre encore ceux de l'épreuve qui vient de finir.
      const before = view.trial.candles.bonus;
      const after = view.trial.bonusCandlesAfter;
      return (
        <CandleTrack
          bonus={Math.max(before, after)}
          maxBonus={maxBonus}
          gainedBonus={after > before}
        />
      );
    }
    case "chapterCompleted":
    case "completed":
    case "ended":
      return null;
  }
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

interface FailureReasonsProps {
  readonly resolution: ResolvedTrialView["resolution"];
}

/**
 * Les règles qui ont fait échouer l'épreuve, une phrase par violation. Les
 * mêmes règles sont mises en avant sur l'horloge.
 */
function FailureReasons({ resolution }: FailureReasonsProps) {
  const intl = useIntl();
  const titleId = useId();
  return (
    <section className="game-screen__failure" aria-labelledby={titleId}>
      <h3 id={titleId} className="game-screen__failure-title">
        <FormattedMessage id="failure.title" />
      </h3>
      <ul>
        {inRevealOrder(resolution).map((violation, index) => {
          const text = describeFailure(intl, violation);
          // Le rapport est figé et trié : l'index suffit à rendre la clé
          // unique, même si deux violations donnent la même phrase.
          const key = String(index) + text;
          return <li key={key}>{text}</li>;
        })}
      </ul>
    </section>
  );
}

/**
 * Les violations section par section, dans l'ordre de révélation. Le moteur
 * les trie par règle puis par section (compareViolations) ; le joueur, lui,
 * relit l'horloge en tournant. Le tri est stable : dans une même section,
 * l'ordre des règles est conservé.
 */
function inRevealOrder(
  resolution: ResolvedTrialView["resolution"],
): readonly ResolvedTrialView["resolution"]["violations"][number][] {
  const rank = new Map(
    resolution.sections.map((section, position) => [section.section, position]),
  );
  const position = (section: number) => rank.get(section) ?? 0;
  return resolution.violations.toSorted(
    (a, b) => position(a.section) - position(b.section),
  );
}

interface ReadyButtonProps {
  readonly ready: boolean;
  readonly readyCount: number;
  readonly playerCount: number;
  readonly onToggle: (ready: boolean) => void;
}

function ReadyButton({
  ready,
  readyCount,
  playerCount,
  onToggle,
}: ReadyButtonProps) {
  const intl = useIntl();
  return (
    <>
      <button
        type="button"
        aria-pressed={ready}
        onClick={() => {
          onToggle(!ready);
        }}
      >
        <FormattedMessage id="game.action.ready" />
      </button>
      <span>
        {intl.formatMessage(
          { id: "game.readyCount" },
          { ready: readyCount, total: playerCount },
        )}
      </span>
    </>
  );
}
