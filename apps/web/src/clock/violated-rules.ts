// Lien entre une violation renvoyée par le moteur et l'icône de la règle sur
// l'horloge. Sert au refus d'une pose comme à l'échec d'une épreuve.

import type { Clock, Violation } from "@quarter-bells/rules";

import { clockRuleKey, sectionRuleKey } from "./rule-keys";

/**
 * Règles de l'horloge à mettre en avant : celles qui ont produit les
 * violations, que ce soit un refus pendant la Pose ou l'échec d'une épreuve
 * à la Résolution. Une violation du plafond général de 24 ne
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
