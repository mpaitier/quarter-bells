import type { ResolvedTrialView, ResolvedView } from "@quarter-bells/protocol";
import { useEffect, useId, useState } from "react";
import { FormattedMessage, useIntl } from "react-intl";

import { CandleTrack } from "../candles/candle-track";
import { ClockFace } from "../clock/clock-face";
import { violatedRules } from "../clock/violated-rules";
import { useSendCommand } from "../gateway/use-game-gateway";
import { prefersReducedMotion } from "../motion/prefers-reduced-motion";
import { describeFailure } from "./failure-text";
import { PhaseSteps } from "./phase-steps";
import { ReadyButton } from "./ready-button";
import { ReadyStatuses } from "./ready-statuses";
import {
  isRevealDone,
  lastRevealedSection,
  revealedPlacements,
  revealedSums,
  violationsInRevealOrder,
} from "./reveal";
import "./game-screen.css";

interface ResolutionScreenProps {
  readonly view: ResolvedView;
}

/**
 * La Résolution (issue #41) : l'aiguille part de la section de départ et
 * révèle les sections une par une dans le sens horaire. Quand tous les
 * joueurs sont prêts, la suivante est révélée (ADR 0021). À la fin
 * seulement, l'issue, les conditions non remplies et les décisions de
 * l'hôte s'affichent.
 */
export function ResolutionScreen({ view }: ResolutionScreenProps) {
  const intl = useIntl();
  const send = useSendCommand();
  const { resolution, startSection } = view.trial;
  const revealed = view.revealedSections;
  const done = isRevealDone(resolution, revealed);
  const [animating, skip] = useRevealAnimation(revealed);
  const isHost = view.viewer === view.host;

  return (
    <div className="game-screen game-screen--phase">
      <PhaseSteps current="resolution" />

      <h2 className="game-screen__phase-title">
        {intl.formatMessage(
          { id: done ? `game.phase.${view.phase}` : "game.phase.revealing" },
          { position: view.clockIndex + 1 },
        )}
      </h2>

      <div className="game-screen__actions">
        {animating ? (
          <button type="button" onClick={skip}>
            <FormattedMessage id="reveal.skip" />
          </button>
        ) : null}

        {done ? null : (
          <>
            <p className="game-screen__reveal-hint">
              <FormattedMessage id="reveal.next" />
            </p>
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
        )}

        {done && isHost && view.phase === "succeeded" ? (
          <button
            type="button"
            onClick={() => {
              send({ type: "continue" });
            }}
          >
            <FormattedMessage id="game.action.continue" />
          </button>
        ) : null}

        {done && isHost && view.phase !== "succeeded" ? (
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

      <ResolutionCandles
        trial={view.trial}
        maxBonus={view.maxBonusCandles}
        done={done}
      />

      {done && !resolution.succeeded ? (
        <FailureReasons resolution={resolution} />
      ) : null}

      <div className="game-screen__clock">
        <ClockFace
          clock={view.clock}
          startSection={startSection}
          placements={revealedPlacements(resolution, revealed, view.viewer)}
          sectionSums={revealedSums(resolution, revealed)}
          needleTurns={Math.max(revealed - 1, 0)}
          revealingSection={lastRevealedSection(resolution, revealed)}
          animated={animating}
          {...(done
            ? {
                highlightedRules: violatedRules(
                  view.clock,
                  resolution.violations,
                ),
              }
            : {})}
        />
      </div>
    </div>
  );
}

/** Durée de la révélation d'une section : aiguille, cartes, somme (clock-face.css). */
const REVEAL_DURATION = 1500;

/**
 * La révélation de la section courante est-elle en train de s'animer ? Elle
 * repart à chaque nouvelle section, peut être passée, et n'a jamais lieu si
 * le système demande de réduire les mouvements (NF-ACC-02).
 */
function useRevealAnimation(revealed: number): [boolean, () => void] {
  const [animating, setAnimating] = useState(() => !prefersReducedMotion());
  const [animatedStep, setAnimatedStep] = useState(revealed);
  // Nouvelle section : l'animation repart, dans le même rendu que la
  // nouvelle vue, pour que l'aiguille tourne au lieu de sauter.
  if (animatedStep !== revealed) {
    setAnimatedStep(revealed);
    setAnimating(!prefersReducedMotion());
  }
  useEffect(() => {
    if (!animating) {
      return;
    }
    const timer = setTimeout(() => {
      setAnimating(false);
    }, REVEAL_DURATION);
    return () => {
      clearTimeout(timer);
    };
  }, [animating, animatedStep]);
  return [
    animating,
    () => {
      setAnimating(false);
    },
  ];
}

interface ResolutionCandlesProps {
  readonly trial: ResolvedTrialView;
  readonly maxBonus: number;
  readonly done: boolean;
}

/**
 * Les bougies bonus pendant la Résolution (F-JEU-14). La bougie gagnée
 * n'arrive qu'à la fin : avant, elle dévoilerait l'issue. Après une
 * réussite, les bonus sont remis à zéro à l'horloge suivante : on montre
 * encore ceux de l'épreuve qui vient de finir.
 */
function ResolutionCandles({ trial, maxBonus, done }: ResolutionCandlesProps) {
  const before = trial.candles.bonus;
  const after = done ? trial.bonusCandlesAfter : before;
  return (
    <CandleTrack
      bonus={Math.max(before, after)}
      maxBonus={maxBonus}
      gainedBonus={after > before}
    />
  );
}

interface FailureReasonsProps {
  readonly resolution: ResolvedTrialView["resolution"];
}

/**
 * Les règles qui ont fait échouer l'épreuve, une phrase par violation, à la
 * fin de la révélation. Les mêmes règles sont mises en avant sur l'horloge.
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
        {violationsInRevealOrder(resolution).map((violation, index) => {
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
