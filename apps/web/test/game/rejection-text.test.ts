import type { CommandRejection } from "@quarter-bells/protocol";
import type { Violation } from "@quarter-bells/rules";
import { createIntl } from "react-intl";
import { describe, expect, it } from "vitest";

import { describeRejection } from "../../src/game/rejection-text";
import { CATALOGS, DEFAULT_LOCALE } from "../../src/i18n/locales";

const intl = createIntl({
  locale: DEFAULT_LOCALE,
  messages: CATALOGS[DEFAULT_LOCALE],
});

describe("describeRejection", () => {
  it("names each rule that refused, with its section", () => {
    const rejection: CommandRejection = {
      reason: "ruleViolation",
      violations: [
        { kind: "maxSum", params: { max: 9 }, section: 1, value: 12 },
        {
          kind: "firstPlacements",
          params: { placementIndexes: [0] },
          section: 2,
          placementIndex: 0,
          attemptedSection: 1,
        },
      ],
    };
    expect(describeRejection(intl, rejection)).toBe(
      "Pose refusée : La section vaut au plus 9 (section de 2 h) et La pose n° 1 se fait devant cette section (section de 4 h).",
    );
  });

  it("names a card count exceeded during the Placement", () => {
    expect(
      describeRejection(intl, {
        reason: "ruleViolation",
        violations: [
          {
            kind: "exactCardCount",
            params: { count: 2 },
            section: 4,
            cardCount: 3,
          },
        ],
      }),
    ).toBe(
      "Pose refusée : Exactement 2 cartes devant cette section (section de 8 h).",
    );
  });

  it.each<Violation>([
    { kind: "minCardCount", params: { min: 1 }, section: 4, cardCount: 0 },
    {
      kind: "ascendingOrder",
      params: {},
      section: 4,
      value: 3,
      previousSection: 3,
      previousValue: 9,
    },
  ])(
    "falls back to a generic sentence for a rule checked at the Resolution only: %o",
    (violation) => {
      expect(
        describeRejection(intl, {
          reason: "ruleViolation",
          violations: [violation],
        }),
      ).toBe("Pose refusée : une règle de la section de 8 h.");
    },
  );

  it.each<[CommandRejection, string]>([
    [
      { reason: "notYourTurn", currentPlayer: "ben" },
      "Ce n'est pas votre tour : c'est à ben de poser.",
    ],
    [
      { reason: "noCandleLeft" },
      "Plus de bougie : posez cette carte face cachée.",
    ],
    [{ reason: "cardNotInHand" }, "Cette carte n'est pas dans votre main."],
    [{ reason: "unknownSection" }, "Cette section n'existe pas."],
    [{ reason: "trialOver" }, "L'épreuve est terminée."],
    [{ reason: "unknownPlayer" }, "Vous ne participez pas à cette partie."],
    [{ reason: "wrongPhase" }, "Cette action n'est pas possible maintenant."],
    [{ reason: "notHost" }, "Seul l'hôte peut faire cela."],
  ])("explains %o", (rejection, text) => {
    expect(describeRejection(intl, rejection)).toBe(text);
  });
});
