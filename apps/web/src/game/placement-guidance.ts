// Guidage de la pose (issue #37, F-JEU-08 et F-JEU-20) : ce que l'écran
// signale au joueur, calculé uniquement à partir de sa vue. Le moteur dit
// quelles poses sont permises (listPlacementOptions, ADR 0016) ; ce module
// le traduit en sections à signaler, cartes à faire briller et règles à
// mettre en avant.

import type { PlacingTrialView, PlayerView } from "@quarter-bells/protocol";
import {
  listPlacementOptions,
  type CardId,
  type Clock,
  type Violation,
} from "@quarter-bells/rules";

import { clockRuleKey, sectionRuleKey } from "../clock/rule-keys";

/** Les options de pose du joueur, depuis sa vue. */
function optionsOf(clock: Clock, trial: PlacingTrialView) {
  return listPlacementOptions(clock, trial.placements, trial.ownSeat.hand);
}

/** Sections où la carte choisie serait refusée. */
export function forbiddenSections(
  view: PlayerView & { readonly trial: PlacingTrialView },
  cardId: CardId,
): ReadonlySet<number> {
  return new Set(
    optionsOf(view.clock, view.trial)
      .filter((option) => option.cardId === cardId && !option.permitted)
      .map((option) => option.sectionIndex),
  );
}

/** Cartes de la main qui ont au moins une pose permise : celles qui brillent. */
export function playableCards(
  view: PlayerView & { readonly trial: PlacingTrialView },
): ReadonlySet<CardId> {
  return new Set(
    optionsOf(view.clock, view.trial)
      .filter((option) => option.permitted)
      .map((option) => option.cardId),
  );
}

/**
 * Règles de l'horloge à mettre en avant après un refus : celles qui ont
 * produit les violations. Une violation du plafond général de 24 ne
 * correspond à aucune icône : elle n'est expliquée que par le message.
 */
export function violatedRules(
  clock: Clock,
  violations: readonly Violation[],
): ReadonlySet<string> {
  const keys = new Set<string>();
  for (const violation of violations) {
    const sectionRules = clock.sections[violation.section]?.rules ?? [];
    const inSection = sectionRules.findIndex((rule) =>
      sameRule(rule, violation),
    );
    if (inSection !== -1) {
      keys.add(sectionRuleKey(violation.section, inSection));
      continue;
    }
    const inClock = clock.clockRules.findIndex((rule) =>
      sameRule(rule, violation),
    );
    if (inClock !== -1) {
      keys.add(clockRuleKey(inClock));
    }
  }
  return keys;
}

/** Même type de règle et mêmes paramètres. */
function sameRule(
  rule: { readonly kind: string; readonly params: object },
  violation: Violation,
): boolean {
  return (
    rule.kind === violation.kind &&
    canonical(rule.params) === canonical(violation.params)
  );
}

/** Forme comparable de paramètres de règle : clés triées, puis JSON. */
function canonical(params: object): string {
  return JSON.stringify(
    Object.entries(params).sort(([a], [b]) => a.localeCompare(b)),
  );
}
