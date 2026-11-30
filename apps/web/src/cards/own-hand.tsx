import type { OwnSeat } from "@quarter-bells/protocol";
import type { CardId } from "@quarter-bells/rules";
import { useIntl } from "react-intl";

import { describeHandCard } from "./card-label";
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
}: OwnHandProps) {
  const intl = useIntl();
  return (
    <section
      className="hand hand--own"
      aria-label={intl.formatMessage({ id: "hand.own.label" })}
    >
      <ul className="hand__cards">
        {seat.hand.map((card) => (
          <li key={card.id}>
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
          </li>
        ))}
      </ul>
      {seat.reserve.length === 0 ? null : (
        <ul
          className="hand__cards hand__cards--reserve"
          aria-label={intl.formatMessage({ id: "hand.own.reserve" })}
        >
          {seat.reserve.map((card) => (
            <li key={card.id}>
              <PlayingCard
                family={card.family}
                label={describeHandCard(intl, card.family, undefined)}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
