import type {
  PlacedCard,
  PlayerView,
  ResolvedTrialView,
} from "@quarter-bells/protocol";
import { FormattedMessage, useIntl } from "react-intl";

import { ClockFace, type SectionSum } from "../clock/clock-face";
import { useSendCommand } from "../gateway/use-game-gateway";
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

  return (
    <div className="game-screen game-screen--phase">
      <h2 className="game-screen__phase-title">
        {intl.formatMessage(
          { id: `game.phase.${view.phase}` as const },
          { position: view.clockIndex + 1, count: view.clockCount },
        )}
      </h2>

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

      <div className="game-screen__clock">
        <ClockFace
          clock={view.clock}
          startSection={
            "trial" in view
              ? view.trial.startSection
              : view.clock.defaultStartSection
          }
          placements={"trial" in view ? revealed(view.trial.resolution) : []}
          {...("trial" in view
            ? { sectionSums: sumsOf(view.trial.resolution) }
            : {})}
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
