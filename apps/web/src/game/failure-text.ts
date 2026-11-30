// Pourquoi une épreuve a échoué (F-JEU-12) : une phrase par violation du
// rapport de Résolution, avec ce qui a été observé. Le moteur a déjà fait
// les comptes ; ce module ne fait que les mettre en mots.

import type { CardFamily, Violation } from "@quarter-bells/rules";
import type { IntlShape } from "react-intl";

import { sectionHour } from "../clock/clock-geometry";
import { describeSectionRule } from "../clock/rule-text";

/** La phrase qui explique une violation à la Résolution. */
export function describeFailure(intl: IntlShape, violation: Violation): string {
  const hour = sectionHour(violation.section);
  switch (violation.kind) {
    case "minCardCount":
      return intl.formatMessage(
        { id: "failure.minCardCount" },
        {
          hour,
          required: cards(intl, violation.params.min, violation.params.family),
          found: violation.cardCount,
        },
      );
    case "exactCardCount":
      return intl.formatMessage(
        { id: "failure.exactCardCount" },
        {
          hour,
          required: cards(
            intl,
            violation.params.count,
            violation.params.family,
          ),
          found: violation.cardCount,
        },
      );
    case "ascendingOrder":
      return intl.formatMessage(
        { id: "failure.ascendingOrder" },
        {
          hour,
          value: violation.value,
          previousHour: sectionHour(violation.previousSection),
          previousValue: violation.previousValue,
        },
      );
    case "maxSum":
      return intl.formatMessage(
        { id: "failure.maxSum" },
        { hour, value: violation.value, max: violation.params.max },
      );
    case "sumInRange":
      return intl.formatMessage(
        { id: "failure.sumInRange" },
        {
          hour,
          value: violation.value,
          min: violation.params.min,
          max: violation.params.max,
        },
      );
    // Contrainte de pose : vérifiée pendant la Pose, elle n'arrive pas dans
    // un rapport de Résolution. Le type l'autorise, la phrase reste juste.
    case "firstPlacements":
      return intl.formatMessage(
        { id: "failure.otherRule" },
        { hour, rule: describeSectionRule(intl, violation).description },
      );
  }
}

/** « 2 cartes Éternité », « 1 carte »… */
function cards(
  intl: IntlShape,
  count: number,
  family: CardFamily | undefined,
): string {
  return intl.formatMessage(
    { id: "failure.cards" },
    { count, family: family ?? "any" },
  );
}
