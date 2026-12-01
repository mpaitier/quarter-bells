// Message affiché quand une commande est refusée. Le moteur donne une raison
// structurée ; le client en fait une phrase traduite (rule-catalog.md,
// « Refus et guidage »).

import type { CommandRejection } from "@quarter-bells/protocol";
import type { Violation } from "@quarter-bells/rules";
import type { IntlShape } from "react-intl";

import { sectionHour } from "../clock/clock-geometry";
import { describeSectionRule } from "../clock/rule-text";

/** La phrase qui explique un refus au joueur. */
export function describeRejection(
  intl: IntlShape,
  rejection: CommandRejection,
): string {
  switch (rejection.reason) {
    case "ruleViolation":
      return intl.formatMessage(
        { id: "rejection.ruleViolation" },
        {
          rules: intl.formatList(
            rejection.violations.map((violation) =>
              describeViolation(intl, violation),
            ),
            { type: "conjunction" },
          ),
        },
      );
    case "notYourTurn":
      return intl.formatMessage(
        { id: "rejection.notYourTurn" },
        { player: rejection.currentPlayer },
      );
    case "noCandleLeft":
    case "cardNotInHand":
    case "unknownSection":
    case "trialOver":
    case "unknownPlayer":
    case "wrongPhase":
    case "notHost":
    case "revealInProgress":
      return intl.formatMessage({ id: `rejection.${rejection.reason}` });
  }
}

/**
 * Une violation : la règle, puis la section concernée. Seules maxSum,
 * sumInRange, exactCardCount et firstPlacements arrivent pendant la Pose ;
 * les autres n'apparaissent qu'à la Résolution, avec une phrase générique.
 */
function describeViolation(intl: IntlShape, violation: Violation): string {
  const hour = sectionHour(violation.section);
  switch (violation.kind) {
    case "maxSum":
    case "sumInRange":
    case "exactCardCount":
    case "firstPlacements":
      return intl.formatMessage(
        { id: "rejection.violation" },
        {
          rule: describeSectionRule(intl, violation).description,
          hour,
        },
      );
    case "minCardCount":
    case "ascendingOrder":
      return intl.formatMessage({ id: "rejection.otherViolation" }, { hour });
  }
}
