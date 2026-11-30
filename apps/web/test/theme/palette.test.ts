// @vitest-environment node
//
// Le test lit des fichiers du dépôt : il n'a pas besoin du DOM de jsdom,
// où import.meta.url n'est pas une URL de fichier.
//
// Couleurs du client web : elles doivent reprendre exactement la palette de
// packages/assets (ADR 0013), et les paires texte sur fond utilisées par
// l'interface doivent respecter le contraste AA des WCAG (NF-ACC-03).

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

const PALETTE_PATH = fileURLToPath(
  new URL(
    "../../../../packages/assets/palettes/quarter-bells.gpl",
    import.meta.url,
  ),
);
const STYLES_PATH = fileURLToPath(
  new URL("../../src/styles.css", import.meta.url),
);

/** Couleurs nommées de la palette Krita : une ligne « R G B nom ». */
function readPalette(): ReadonlyMap<string, string> {
  const colors = new Map<string, string>();
  for (const line of readFileSync(PALETTE_PATH, "utf8").split(/\r?\n/)) {
    const match = /^\s*(\d+)\s+(\d+)\s+(\d+)\s+(\S+)\s*$/.exec(line);
    if (match !== null) {
      const [, r, g, b, name] = match;
      const hex = [r, g, b]
        .map((channel) => Number(channel).toString(16).padStart(2, "0"))
        .join("");
      colors.set(String(name), `#${hex}`);
    }
  }
  return colors;
}

/** Variables --color-* déclarées dans styles.css. */
function readCssColors(): ReadonlyMap<string, string> {
  const css = readFileSync(STYLES_PATH, "utf8");
  return new Map(
    [...css.matchAll(/--color-([a-z-]+):\s*(#[0-9a-f]{6})/gi)].map(
      ([, name, hex]) => [String(name), String(hex).toLowerCase()],
    ),
  );
}

/** Luminance relative d'une couleur sRGB, selon les WCAG 2.2. */
function luminance(hex: string): number {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Rapport de contraste entre deux couleurs, de 1 à 21. */
function contrast(first: string, second: string): number {
  const [light, dark] = [luminance(first), luminance(second)].sort(
    (a, b) => b - a,
  );
  return ((light ?? 0) + 0.05) / ((dark ?? 0) + 0.05);
}

const palette = readPalette();

function color(name: string): string {
  const hex = palette.get(name);
  if (hex === undefined) {
    throw new Error(`No color ${name} in the palette`);
  }
  return hex;
}

describe("palette", () => {
  it("declares in styles.css every color of the palette, with the same value", () => {
    expect(Object.fromEntries(readCssColors())).toEqual(
      Object.fromEntries(palette),
    );
  });

  it("has the colors of both card families", () => {
    expect(palette.has("ambre")).toBe(true);
    expect(palette.has("violet")).toBe(true);
  });

  // Texte : 4,5 au moins (niveau AA, texte de taille normale).
  it.each([
    ["creme", "bleu-nuit", "page text, rule labels"],
    ["bleu-nuit", "creme", "card values"],
    ["laiton", "bleu-nuit", "title of the hand whose turn it is"],
    ["creme", "vert", "sum of a section in ascending order"],
    ["creme", "rouge", "sum of a section out of order"],
  ])("keeps %s text on %s readable (%s)", (text, background) => {
    expect(contrast(color(text), color(background))).toBeGreaterThanOrEqual(
      4.5,
    );
  });

  // Symboles des familles : 3 au moins, le seuil des éléments graphiques
  // (WCAG 1.4.11). C'est leur forme qui distingue les familles (NF-ACC-01).
  it.each([
    ["bleu-nuit", "ambre", "lightning on an Instant card back"],
    ["creme", "violet", "infinity on an Eternity card back"],
    ["violet", "creme", "infinity on an Eternity card front"],
    ["bleu-nuit", "creme", "outline of the lightning on a card front"],
    ["ambre", "bleu-nuit", "lightning on a rule icon"],
  ])("keeps %s symbols on %s visible (%s)", (symbol, background) => {
    expect(contrast(color(symbol), color(background))).toBeGreaterThanOrEqual(
      3,
    );
  });
});
