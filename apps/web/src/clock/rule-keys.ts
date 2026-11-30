// Clés des règles dessinées sur l'horloge, pour désigner celles à mettre en
// avant : règle n° `ruleIndex` d'une section, ou règle centrale n°
// `ruleIndex` de l'horloge (dans clock.clockRules).

export function sectionRuleKey(section: number, ruleIndex: number): string {
  return `section:${String(section)}:${String(ruleIndex)}`;
}

export function clockRuleKey(ruleIndex: number): string {
  return `clock:${String(ruleIndex)}`;
}
