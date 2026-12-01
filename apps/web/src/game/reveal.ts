// Révélation de la Résolution (F-JEU-12, ADR 0021) : ce que l'horloge
// montre quand les `revealed` premières sections du rapport sont révélées.
// Le rapport contient déjà tout : rien n'est recalculé ici, on ne fait que
// choisir ce qui est visible.

import type { PlacedCard, ResolvedTrialView } from "@quarter-bells/protocol";
import type { Clock, PlayerId } from "@quarter-bells/rules";

import type { SectionSum } from "../clock/clock-face";
import { clockRuleKey, sectionRuleKey } from "../clock/rule-keys";
import { violatedRules } from "../clock/violated-rules";

type Resolution = ResolvedTrialView["resolution"];

/** Toutes les sections sont révélées : l'issue peut s'afficher. */
export function isRevealDone(
  resolution: Resolution,
  revealed: number,
): boolean {
  return revealed >= resolution.sections.length;
}

/** La dernière section révélée, celle que pointe l'aiguille. */
export function lastRevealedSection(
  resolution: Resolution,
  revealed: number,
): number | undefined {
  return resolution.sections[revealed - 1]?.section;
}

/**
 * Les cartes posées, telles qu'on les voit à ce point de la révélation.
 * Une section révélée montre toutes ses cartes face visible. Ailleurs, une
 * carte reste comme pendant la Pose : visible si elle a été posée face
 * visible ou par celui qui regarde (F-JEU-11), de dos sinon.
 */
export function revealedPlacements(
  resolution: Resolution,
  revealed: number,
  viewer: PlayerId,
): readonly PlacedCard[] {
  return resolution.sections.flatMap((section, position) =>
    section.placements.map((placed): PlacedCard => {
      const known =
        position < revealed || placed.faceUp || placed.player === viewer;
      return known
        ? {
            sectionIndex: placed.sectionIndex,
            player: placed.player,
            faceUp: position < revealed || placed.faceUp,
            card: { family: placed.card.family, value: placed.card.value },
          }
        : {
            sectionIndex: placed.sectionIndex,
            player: placed.player,
            faceUp: false,
            card: { family: placed.card.family },
          };
    }),
  );
}

/** Somme et ordre des sections déjà révélées, tels que le rapport les donne. */
export function revealedSums(
  resolution: Resolution,
  revealed: number,
): ReadonlyMap<number, SectionSum> {
  return new Map(
    resolution.sections
      .slice(0, revealed)
      .map((section) => [
        section.section,
        { value: section.value, ascending: section.ascending },
      ]),
  );
}

/**
 * Les violations section par section, dans l'ordre de révélation. Le moteur
 * les trie par règle puis par section (compareViolations) ; le joueur, lui,
 * relit l'horloge en tournant. Le tri est stable : dans une même section,
 * l'ordre des règles est conservé.
 */
export function violationsInRevealOrder(
  resolution: Resolution,
): Resolution["violations"] {
  const rank = new Map(
    resolution.sections.map((section, position) => [section.section, position]),
  );
  const position = (section: number) => rank.get(section) ?? 0;
  return resolution.violations.toSorted(
    (a, b) => position(a.section) - position(b.section),
  );
}

/** Règles de l'horloge entourées à ce point de la révélation (clés de rule-keys.ts). */
export interface RuleStatuses {
  /** Non respectées : entourées de rouge. */
  readonly violated: ReadonlySet<string>;
  /** Respectées : entourées de vert. */
  readonly satisfied: ReadonlySet<string>;
}

/**
 * Les règles à entourer quand les `revealed` premières sections sont
 * révélées. Une règle de section prend sa couleur avec sa section. Une
 * règle centrale de l'horloge vaut pour toutes les sections : elle passe au
 * rouge dès qu'une section révélée l'enfreint, mais n'est dite respectée
 * qu'une fois tout révélé.
 */
export function ruleStatuses(
  clock: Clock,
  resolution: Resolution,
  revealed: number,
): RuleStatuses {
  const revealedSections = resolution.sections
    .slice(0, revealed)
    .map((section) => section.section);
  const violated = violatedRules(
    clock,
    resolution.violations.filter((violation) =>
      revealedSections.includes(violation.section),
    ),
  );
  const sectionKeys = revealedSections.flatMap((section) =>
    (clock.sections[section]?.rules ?? []).map((_rule, index) =>
      sectionRuleKey(section, index),
    ),
  );
  const clockKeys = isRevealDone(resolution, revealed)
    ? clock.clockRules.map((_rule, index) => clockRuleKey(index))
    : [];
  return {
    violated,
    satisfied: new Set(
      [...sectionKeys, ...clockKeys].filter((key) => !violated.has(key)),
    ),
  };
}
