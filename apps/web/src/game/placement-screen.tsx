import type { CommandRejection, PlacementView } from "@quarter-bells/protocol";
import { availableCandles, type CardId } from "@quarter-bells/rules";
import { useId, useState, type KeyboardEvent } from "react";
import { FormattedMessage, useIntl } from "react-intl";

import { describeHandCard } from "../cards/card-label";
import { OtherHand } from "../cards/other-hand";
import { OwnHand } from "../cards/own-hand";
import { ClockFace } from "../clock/clock-face";
import {
  useCommandRejected,
  useSendCommand,
} from "../gateway/use-game-gateway";
import { useSettings } from "../settings/use-settings";
import {
  forbiddenSections,
  playableCards,
  violatedRules,
} from "./placement-guidance";
import { describeRejection } from "./rejection-text";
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
  const [{ guidance }, updateSettings] = useSettings();
  const faceUpId = useId();
  const guidanceId = useId();

  const [selectedCardId, setSelectedCardId] = useState<CardId | undefined>();
  const [faceUp, setFaceUp] = useState(false);
  const [rejection, setRejection] = useState<CommandRejection | undefined>();

  const { trial, viewer } = view;
  const myTurn = trial.currentPlayer === viewer;
  const candlesLeft = availableCandles(trial.candles);
  const candlesTotal = trial.candles.base + trial.candles.bonus;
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
      // Sans bougie, la case est désactivée : on ne garde pas un choix
      // devenu impossible.
      faceUp: faceUp && candlesLeft > 0,
    });
  }

  function onKeyDown(event: KeyboardEvent): void {
    if (event.key === "Escape" && selected !== undefined) {
      cancel();
    }
  }

  const otherSeats = trial.otherSeats.map((seat) => (
    <OtherHand
      key={seat.player}
      seat={seat}
      active={seat.player === trial.currentPlayer}
    />
  ));

  return (
    // Échap annule la sélection où que soit le focus dans l'écran.
    <div className="game-screen game-screen--placement" onKeyDown={onKeyDown}>
      <p className="game-screen__turn" role="status">
        {intl.formatMessage(
          { id: myTurn ? "game.turn.yours" : "game.turn.other" },
          { player: trial.currentPlayer },
        )}
      </p>

      <div className="game-screen__others">{otherSeats}</div>

      <div className="game-screen__own">
        <OwnHand
          seat={trial.ownSeat}
          selectedCardId={selected?.id}
          glowingCardIds={glowing}
          {...(myTurn ? { onSelect: selectCard } : {})}
        />

        <div className="game-screen__controls">
          <p className="game-screen__candles">
            {intl.formatMessage(
              { id: "game.candles" },
              {
                left: candlesLeft,
                total: candlesTotal,
                bonus: trial.candles.bonus,
              },
            )}
          </p>
          <label htmlFor={faceUpId}>
            <input
              id={faceUpId}
              type="checkbox"
              checked={faceUp && candlesLeft > 0}
              disabled={!myTurn || candlesLeft === 0}
              onChange={(event) => {
                setFaceUp(event.target.checked);
              }}
            />
            <FormattedMessage id="game.faceUp" />
          </label>
          {selected === undefined ? null : (
            <button type="button" onClick={cancel}>
              <FormattedMessage id="game.cancelSelection" />
            </button>
          )}
          <label htmlFor={guidanceId}>
            <input
              id={guidanceId}
              type="checkbox"
              checked={guidance}
              onChange={(event) => {
                updateSettings({ guidance: event.target.checked });
              }}
            />
            <FormattedMessage id="settings.guidance" />
          </label>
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

      <div className="game-screen__clock">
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
