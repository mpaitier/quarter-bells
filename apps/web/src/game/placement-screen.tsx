import type { CommandRejection, PlacementView } from "@quarter-bells/protocol";
import { availableCandles, type CardId } from "@quarter-bells/rules";
import { useEffect, useState, type KeyboardEvent } from "react";
import { FormattedMessage, useIntl } from "react-intl";

import { CandleTrack } from "../candles/candle-track";
import { describeHandCard } from "../cards/card-label";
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
  const dealing = useDealing(view.trial.placements.length === 0);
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
        <OtherHand seat={seat} active={seat.player === trial.currentPlayer} />
      </div>
    );
  });

  return (
    // Échap annule la sélection où que soit le focus dans l'écran.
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
          {...(myTurn ? { onSelect: selectCard } : {})}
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
                  card: describeHandCard(intl, selected.family, selected.value),
                },
              )}
        </p>

        {/* Zone toujours présente : un lecteur d'écran n'annonce un message
            que si sa zone existait avant, et l'horloge ne saute pas quand
            un refus s'affiche. */}
        <p className="game-screen__rejection" role="alert">
          {rejection === undefined ? null : describeRejection(intl, rejection)}
        </p>
      </div>

      <div className="game-screen__table">
        {otherSeats}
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
  );
}

/** Durée de l'animation de distribution, en millisecondes (game-screen.css). */
const DEAL_DURATION = 1300;

/**
 * Distribution (F-JEU-02) : au début de la Pose, les cartes arrivent dans
 * les mains, puis l'écran passe à la Pose. Seulement avant la première pose
 * (un joueur qui prend l'appareil en cours de Pose ne revoit pas la
 * distribution) et sans animation si le système demande de réduire les
 * mouvements.
 */
function useDealing(start: boolean): boolean {
  const [dealing, setDealing] = useState(
    () => start && !prefersReducedMotion(),
  );
  useEffect(() => {
    if (!dealing) {
      return;
    }
    const timer = setTimeout(() => {
      setDealing(false);
    }, DEAL_DURATION);
    return () => {
      clearTimeout(timer);
    };
  }, [dealing]);
  return dealing;
}
