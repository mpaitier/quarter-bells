import type { Violation } from "@quarter-bells/rules";
import { createIntl } from "react-intl";
import { describe, expect, it } from "vitest";

import { describeFailure } from "../../src/game/failure-text";
import { CATALOGS, DEFAULT_LOCALE } from "../../src/i18n/locales";

const intl = createIntl({
  locale: DEFAULT_LOCALE,
  messages: CATALOGS[DEFAULT_LOCALE],
});

describe("describeFailure", () => {
  it.each<[string, Violation, string]>([
    [
      "missing cards of a family",
      {
        kind: "minCardCount",
        params: { min: 1, family: "eternity" },
        section: 1,
        cardCount: 0,
      },
      "Section de 2 h : il faut au moins 1 carte Éternité, il y en a 0.",
    ],
    [
      "an empty section",
      { kind: "minCardCount", params: { min: 1 }, section: 0, cardCount: 0 },
      "Section de 12 h : il faut au moins 1 carte, il y en a 0.",
    ],
    [
      "a wrong number of cards",
      {
        kind: "exactCardCount",
        params: { count: 2, family: "instant" },
        section: 4,
        cardCount: 3,
      },
      "Section de 8 h : il faut exactement 2 cartes Instant, il y en a 3.",
    ],
    [
      "a section worth less than the previous one",
      {
        kind: "ascendingOrder",
        params: {},
        section: 3,
        value: 12,
        previousSection: 2,
        previousValue: 14,
      },
      "Section de 6 h : elle vaut 12, moins que la section de 4 h qui vaut 14.",
    ],
    [
      "a section over its maximum",
      { kind: "maxSum", params: { max: 24 }, section: 5, value: 26 },
      "Section de 10 h : elle vaut 26, plus que le maximum de 24.",
    ],
    [
      "a section out of its range",
      { kind: "sumInRange", params: { min: 9, max: 15 }, section: 2, value: 7 },
      "Section de 4 h : elle vaut 7, alors qu'elle doit valoir entre 9 et 15.",
    ],
    [
      "a placement constraint",
      {
        kind: "firstPlacements",
        params: { placementIndexes: [0] },
        section: 1,
        placementIndex: 0,
        attemptedSection: 3,
      },
      "Section de 2 h : règle non respectée (La pose n° 1 se fait devant cette section).",
    ],
  ])("explains %s", (_case, violation, text) => {
    expect(describeFailure(intl, violation)).toBe(text);
  });
});
