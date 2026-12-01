import type { PlacedCard } from "@quarter-bells/protocol";
import { useIntl } from "react-intl";

import { CARD_HEIGHT, CARD_WIDTH, CardArt } from "../cards/card-art";
import { describePlacedCard } from "../cards/card-label";

interface PlacedCardIconProps {
  readonly placed: PlacedCard;
  /** Centre de la carte. */
  readonly x: number;
  readonly y: number;
}

/**
 * Une carte posée devant une section. Trois cas, selon ce que la vue du
 * joueur contient :
 * - face visible : nombre et famille ;
 * - posée face cachée par ce joueur : il revoit sa valeur (F-JEU-11), la
 *   carte reste marquée comme cachée (contour pointillé) ;
 * - posée face cachée par un autre : le dos, qui ne montre que la famille.
 */
export function PlacedCardIcon({ placed, x, y }: PlacedCardIconProps) {
  const intl = useIntl();
  const { card, faceUp } = placed;
  const label = describePlacedCard(intl, placed);
  const transform = `translate(${String(x - CARD_WIDTH / 2)} ${String(y - CARD_HEIGHT / 2)})`;

  return (
    <g
      className="placed-card"
      transform={transform}
      role="img"
      aria-label={label}
    >
      <title>{label}</title>
      {/* Groupe à part : la carte se retourne à la révélation sans toucher
          à la translation qui la place (une transformation CSS remplacerait
          l'attribut). */}
      <g className="placed-card__art">
        <CardArt
          family={card.family}
          value={"value" in card ? card.value : undefined}
          placedFaceDown={!faceUp}
        />
      </g>
    </g>
  );
}
