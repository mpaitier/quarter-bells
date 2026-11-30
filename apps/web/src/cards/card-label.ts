// Nom accessible d'une carte, lu par les lecteurs d'écran et affiché au
// survol. Il dit ce que le joueur voit : famille, valeur si elle est connue,
// et face de la carte.

import type { PlacedCard } from "@quarter-bells/protocol";
import type { CardFamily } from "@quarter-bells/rules";
import type { IntlShape } from "react-intl";

function familyName(intl: IntlShape, family: CardFamily): string {
  return intl.formatMessage({ id: `card.family.${family}` as const });
}

/** Une carte en main, ou en réserve : sa valeur si le joueur la connaît. */
export function describeHandCard(
  intl: IntlShape,
  family: CardFamily,
  value: number | undefined,
): string {
  const name = familyName(intl, family);
  return value === undefined
    ? intl.formatMessage({ id: "card.label.hidden" }, { family: name })
    : intl.formatMessage({ id: "card.label.inHand" }, { family: name, value });
}

/** Une carte posée devant une section, telle que la vue du joueur la montre. */
export function describePlacedCard(
  intl: IntlShape,
  placed: PlacedCard,
): string {
  const { card, faceUp } = placed;
  const family = familyName(intl, card.family);
  if (!("value" in card)) {
    return intl.formatMessage({ id: "card.label.hidden" }, { family });
  }
  return intl.formatMessage(
    { id: faceUp ? "card.label.faceUp" : "card.label.ownFaceDown" },
    { family, value: card.value },
  );
}
