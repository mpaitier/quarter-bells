import type { OwnSeat } from "@quarter-bells/protocol";
import type { CardId } from "@quarter-bells/rules";
import { useIntl } from "react-intl";

import type { DealtCounts } from "./deal-counts";

import { describeHandCard } from "./card-label";
import { DealtItem } from "./dealt-item";
import { PlayingCard } from "./playing-card";

interface OwnHandProps {
  readonly seat: OwnSeat;
  /** Carte sélectionnée, surélevée. */
  readonly selectedCardId?: CardId | undefined;
  /** Cartes qui brillent : celles qui ont une pose permise, après un refus. */
  readonly glowingCardIds?: ReadonlySet<CardId>;
  /**
   * Sélection d'une carte de la main. Sans gestionnaire (pas son tour, par
   * exemple), les cartes ne sont que des images.
   */
  readonly onSelect?: (cardId: CardId) => void;
  /**
   * Pendant la distribution, cartes déjà reçues dans la main et la réserve.
   * Absent : tout est distribué.
   */
  readonly dealt?: DealtCounts | undefined;
}

/**
 * La main du joueur, cartes face visible, et sa réserve en partie à 2 : il
 * n'en connaît que les familles, elles se montrent de dos.
 *
 * Le composant ne reçoit que des données de la vue du joueur ; c'est l'écran
 * de jeu qui décide de ce que fait une sélection.
 */
export function OwnHand({
  seat,
  selectedCardId,
  glowingCardIds,
  onSelect,
  dealt,
}: OwnHandProps) {
  const intl = useIntl();
  return (
    <section
      className="hand hand--own"
      aria-label={intl.formatMessage({ id: "hand.own.label" })}
    >
      <ul className="hand__cards">
        {seat.hand.map((card, position) => (
          <DealtItem
            key={card.id}
            dealt={dealt === undefined || position < dealt.hand}
          >
            <PlayingCard
              family={card.family}
              value={card.value}
              label={describeHandCard(intl, card.family, card.value)}
              selected={card.id === selectedCardId}
              glowing={glowingCardIds?.has(card.id) ?? false}
              {...(onSelect === undefined
                ? {}
                : {
                    onSelect: () => {
                      onSelect(card.id);
                    },
                  })}
            />
          </DealtItem>
        ))}
      </ul>
      {seat.reserve.length === 0 ? null : (
        <ul
          className="hand__cards hand__cards--reserve"
          aria-label={intl.formatMessage({ id: "hand.own.reserve" })}
        >
          {seat.reserve.map((card, position) => (
            <DealtItem
              key={card.id}
              dealt={dealt === undefined || position < dealt.reserve}
            >
              <PlayingCard
                family={card.family}
                label={describeHandCard(intl, card.family, undefined)}
              />
            </DealtItem>
          ))}
        </ul>
      )}
    </section>
  );
}
