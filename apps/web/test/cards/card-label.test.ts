import type { PlacedCard } from "@quarter-bells/protocol";
import { createIntl } from "react-intl";
import { describe, expect, it } from "vitest";

import {
  describeHandCard,
  describePlacedCard,
} from "../../src/cards/card-label";
import { CATALOGS, DEFAULT_LOCALE } from "../../src/i18n/locales";

const intl = createIntl({
  locale: DEFAULT_LOCALE,
  messages: CATALOGS[DEFAULT_LOCALE],
});

describe("describeHandCard", () => {
  it("names a card the player knows by its family and value", () => {
    expect(describeHandCard(intl, "instant", 7)).toBe("Instant 7");
  });

  it("names a card seen from the back by its family only", () => {
    expect(describeHandCard(intl, "eternity", undefined)).toBe(
      "Éternité, face cachée",
    );
  });
});

describe("describePlacedCard", () => {
  it.each<[PlacedCard, string]>([
    [
      {
        sectionIndex: 0,
        player: "ana",
        faceUp: true,
        card: { family: "instant", value: 3 },
      },
      "Instant 3, face visible",
    ],
    [
      {
        sectionIndex: 0,
        player: "ana",
        faceUp: false,
        card: { family: "eternity", value: 9 },
      },
      "Éternité 9, posée face cachée",
    ],
    [
      {
        sectionIndex: 0,
        player: "ben",
        faceUp: false,
        card: { family: "instant" },
      },
      "Instant, face cachée",
    ],
  ])("names %o", (placed, label) => {
    expect(describePlacedCard(intl, placed)).toBe(label);
  });
});
