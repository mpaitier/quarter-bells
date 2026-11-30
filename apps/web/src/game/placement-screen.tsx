import type { CommandRejection, PlacementView } from "@quarter-bells/protocol";
import {
  availableCandles,
  type CardId,
  type PlayerId,
} from "@quarter-bells/rules";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { FormattedMessage, useIntl } from "react-intl";

import { CandleTrack } from "../candles/candle-track";
import { describeHandCard } from "../cards/card-label";
import { DealContext, type DealOrigin } from "../cards/deal-context";
import { DEAL_FLIGHT } from "../cards/dealt-item";
import { OtherHand } from "../cards/other-hand";
import { OwnHand } from "../cards/own-hand";
import { ClockFace } from "../clock/clock-face";
import { violatedRules } from "../clock/violated-rules";
import {
  useCommandRejected,
  useSendCommand,
} from "../gateway/use-game-gateway";
import { prefersReducedMotion } from "../motion/prefers-reduced-motion";
import { useSettings } from "../settings/use-settings";
import { DealDeck } from "./deal-deck";
import { dealSequence, dealtCounts, type DealSeat } from "./deal-sequence";
import { PhaseSteps } from "./phase-steps";
import { forbiddenSections, playableCards } from "./placement-guidance";
import { describeRejection } from "./rejection-text";
import { seatPosition, tableSeats } from "./table-seats";
import "./game-screen.css";

const NONE: ReadonlySet<never> = new Set();

interface PlacementScreenProps {
  readonly view: PlacementView;
}

/**
 * La Pose (issue #37) : le joueur dont c'est le tour sélectionne une carte,
 * choisit sa face, puis une section. Tout part de sa vue ; la pose est une
 * commande envoyée à la passerelle, que la partie accepte ou refuse.
 *
 * Ordre de tabulation : la main et la face d'abord, puis les sections de
 * l'horloge, dans l'ordre où le joueur s'en sert.
 */
export function PlacementScreen({ view }: PlacementScreenProps) {
  const intl = useIntl();
  const send = useSendCommand();
  const [{ guidance }] = useSettings();

  const [selectedCardId, setSelectedCardId] = useState<CardId | undefined>();
  const [faceUp, setFaceUp] = useState(false);
  // Distribution (issue #40) : une carte à la fois, depuis le paquet.
  const sequence = dealSequence(dealSeatsOf(view));
  const dealStep = useDealing(
    view.trial.placements.length === 0,
    sequence.length,
  );
  const dealing = dealStep !== undefined;
  const counts =
    dealStep === undefined ? undefined : dealtCounts(sequence, dealStep);
  const dealtFor = (player: PlayerId) =>
    counts === undefined ? undefined : (counts.get(player) ?? NOTHING_DEALT);
  const deckRef = useRef<HTMLDivElement>(null);
  const [dealOrigin] = useState<DealOrigin>(() => ({
    origin: () => deckRef.current?.getBoundingClientRect(),
  }));
  const [rejection, setRejection] = useState<CommandRejection | undefined>();

  const { trial, viewer } = view;
  const myTurn = trial.currentPlayer === viewer;
  const candlesLeft = availableCandles(trial.candles);
  // Une carte posée quitte la main : la sélection s'efface d'elle-même.
  const selected = trial.ownSeat.hand.find(
    (card) => card.id === selectedCardId,
  );

  // Après un refus, la carte revient en main : rien n'est sélectionné, et le
  // joueur est guidé vers la règle et les cartes jouables (F-JEU-20).
  useCommandRejected((reason) => {
    setRejection(reason);
    setSelectedCardId(undefined);
  });

  const violations =
    rejection?.reason === "ruleViolation" ? rejection.violations : [];
  const forbidden =
    guidance && selected !== undefined
      ? forbiddenSections(view, selected.id)
      : NONE;
  const glowing =
    guidance && violations.length > 0 ? playableCards(view) : NONE;
  const highlighted =
    guidance && violations.length > 0
      ? violatedRules(view.clock, violations)
      : NONE;

  function selectCard(cardId: CardId): void {
    setRejection(undefined);
    setSelectedCardId((current) => (current === cardId ? undefined : cardId));
  }

  function cancel(): void {
    setSelectedCardId(undefined);
  }

  function place(cardId: CardId, sectionIndex: number): void {
    send({
      type: "placeCard",
      cardId,
      sectionIndex,
      // Sans bougie, la case disparaît : on ne garde pas un choix devenu
      // impossible.
      faceUp: faceUp && candlesLeft > 0,
      // Sans guidage, le joueur est libre de franchir une borne connue
      // (ADR 0019).
      guided: guidance,
    });
  }

  function onKeyDown(event: KeyboardEvent): void {
    if (event.key === "Escape" && selected !== undefined) {
      cancel();
    }
  }

  // Les autres joueurs autour de l'horloge, à leur place (table-seats.ts).
  // Le joueur qui regarde est en bas : sa main est sous la table.
  const angles = new Map(
    tableSeats(view.turnOrder, viewer).map((seat) => [seat.player, seat.angle]),
  );
  const otherSeats = trial.otherSeats.map((seat) => {
    const { left, top } = seatPosition(angles.get(seat.player) ?? 0);
    return (
      <div
        key={seat.player}
        className="table-seat"
        style={{ left: String(left) + "%", top: String(top) + "%" }}
      >
        <OtherHand
          seat={seat}
          active={seat.player === trial.currentPlayer}
          dealt={dealtFor(seat.player)}
        />
      </div>
    );
  });

  return (
    // Échap annule la sélection où que soit le focus dans l'écran.
    <DealContext value={dealing ? dealOrigin : undefined}>
      <div
        className={
          dealing
            ? "game-screen game-screen--placement game-screen--dealing"
            : "game-screen game-screen--placement"
        }
        onKeyDown={onKeyDown}
      >
        <PhaseSteps current={dealing ? "dealing" : "placement"} />

        <p className="game-screen__turn" role="status">
          {intl.formatMessage(
            { id: myTurn ? "game.turn.yours" : "game.turn.other" },
            { player: trial.currentPlayer },
          )}
        </p>

        <CandleTrack
          base={trial.candles.base}
          bonus={trial.candles.bonus}
          spent={trial.candles.spent}
          maxBonus={view.maxBonusCandles}
          {...(myTurn && candlesLeft > 0
            ? {
                faceUp: {
                  active: faceUp,
                  onToggle: () => {
                    setFaceUp((current) => !current);
                  },
                },
              }
            : {})}
        />

        <div className="game-screen__own">
          <OwnHand
            seat={trial.ownSeat}
            selectedCardId={selected?.id}
            glowingCardIds={glowing}
            dealt={dealtFor(viewer)}
            {...(myTurn && !dealing ? { onSelect: selectCard } : {})}
          />

          <div className="game-screen__controls">
            {selected === undefined ? null : (
              <button type="button" onClick={cancel}>
                <FormattedMessage id="game.cancelSelection" />
              </button>
            )}
          </div>

          <p className="game-screen__hint" role="status">
            {selected === undefined
              ? intl.formatMessage({ id: "game.hint.chooseCard" })
              : intl.formatMessage(
                  { id: "game.hint.chooseSection" },
                  {
                    card: describeHandCard(
                      intl,
                      selected.family,
                      selected.value,
                    ),
                  },
                )}
          </p>

          {/* Zone toujours présente : un lecteur d'écran n'annonce un message
            que si sa zone existait avant, et l'horloge ne saute pas quand
            un refus s'affiche. */}
          <p className="game-screen__rejection" role="alert">
            {rejection === undefined
              ? null
              : describeRejection(intl, rejection)}
          </p>
        </div>

        <div className="game-screen__table">
          {otherSeats}
          {dealStep === undefined ? null : (
            <DealDeck ref={deckRef} remaining={sequence.length - dealStep} />
          )}
          <ClockFace
            clock={view.clock}
            startSection={trial.startSection}
            placements={trial.placements}
            forbiddenSections={forbidden}
            highlightedRules={highlighted}
            {...(myTurn && selected !== undefined
              ? {
                  onSelectSection: (sectionIndex: number) => {
                    place(selected.id, sectionIndex);
                  },
                }
              : {})}
          />
        </div>
      </div>
    </DealContext>
  );
}

/** Rien de reçu : la main d'un joueur avant sa première carte. */
const NOTHING_DEALT = { hand: 0, reserve: 0 } as const;

/** Temps entre deux cartes qui quittent le paquet, en millisecondes. */
const DEAL_STEP = 220;

/** Ce que reçoit chaque joueur, dans l'ordre de passage. */
function dealSeatsOf(view: PlacementView): readonly DealSeat[] {
  const { ownSeat, otherSeats } = view.trial;
  const seats = [ownSeat, ...otherSeats];
  return view.turnOrder.flatMap((player) => {
    const seat = seats.find((candidate) => candidate.player === player);
    return seat === undefined
      ? []
      : [{ player, hand: seat.hand.length, reserve: seat.reserve.length }];
  });
}

/**
 * Distribution (issue #40) : au début de la Pose, les cartes quittent le
 * paquet une à une, puis l'écran passe à la Pose. Renvoie le nombre de
 * cartes déjà données, ou undefined une fois la distribution finie.
 *
 * Seulement avant la première pose (un joueur qui prend l'appareil en cours
 * de Pose ne revoit pas la distribution), et pas du tout si le système
 * demande de réduire les mouvements.
 */
function useDealing(start: boolean, total: number): number | undefined {
  const [step, setStep] = useState<number | undefined>(() =>
    start && !prefersReducedMotion() ? 0 : undefined,
  );
  useEffect(() => {
    if (step === undefined) {
      return;
    }
    // Une carte de plus à chaque pas ; après la dernière, le temps de son
    // trajet, et la Pose commence.
    const timer = setTimeout(
      () => {
        setStep(step < total ? step + 1 : undefined);
      },
      step < total ? DEAL_STEP : DEAL_FLIGHT,
    );
    return () => {
      clearTimeout(timer);
    };
  }, [step, total]);
  return step;
}
