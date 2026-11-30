import type { OtherSeat } from "@quarter-bells/protocol";
import { useId } from "react";
import { useIntl } from "react-intl";

import type { DealtCounts } from "./deal-counts";

import { describeHandCard } from "./card-label";
import { DealtItem } from "./dealt-item";
import { PlayingCard } from "./playing-card";

interface OtherHandProps {
  readonly seat: OtherSeat;
  /** C'est à ce joueur de poser : sa main est mise en évidence (F-JEU-07). */
  readonly active?: boolean;
  /**
   * Pendant la distribution, cartes déjà reçues dans la main et la réserve.
   * Absent : tout est distribué.
   */
  readonly dealt?: DealtCounts | undefined;
}

/**
 * La main d'un autre joueur : le dos de ses cartes, donc leur famille sans
 * leur valeur, puis sa réserve en partie à 2.
 *
 * Les cartes n'ont pas d'identifiant dans la vue : elles se repèrent par leur
 * position, qui ne change qu'en fin de liste quand le joueur en pose une.
 */
export function OtherHand({ seat, active = false, dealt }: OtherHandProps) {
  const intl = useIntl();
  const titleId = useId();
  return (
    <section
      className={active ? "hand hand--other hand--active" : "hand hand--other"}
      aria-labelledby={titleId}
    >
      <h2 id={titleId} className="hand__title">
        {intl.formatMessage(
          { id: active ? "hand.other.activeLabel" : "hand.other.label" },
          { player: seat.player },
        )}
      </h2>
      <ul className="hand__cards">
        {seat.hand.map((card, position) => (
          <DealtItem
            key={position}
            dealt={dealt === undefined || position < dealt.hand}
          >
            <PlayingCard
              family={card.family}
              label={describeHandCard(intl, card.family, undefined)}
            />
          </DealtItem>
        ))}
      </ul>
      {seat.reserve.length === 0 ? null : (
        <ul
          className="hand__cards hand__cards--reserve"
          aria-label={intl.formatMessage(
            { id: "hand.other.reserve" },
            { player: seat.player },
          )}
        >
          {seat.reserve.map((card, position) => (
            <DealtItem
              key={position}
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
