import { useIntl } from "react-intl";

import { FamilyGlyph } from "../cards/family-glyph";
import type { RuleText } from "./rule-text";

/** Taille d'une icône de règle, dans le repère du viewBox. */
export const RULE_ICON_WIDTH = 10;
const RULE_ICON_HEIGHT = 6.5;

/** La coche d'une règle respectée, sur le coin en haut à droite de l'icône. */
const CHECK_POSITION = `translate(${String(RULE_ICON_WIDTH / 2)} ${String(-RULE_ICON_HEIGHT / 2)})`;

interface RuleIconProps {
  readonly rule: RuleText;
  /** Centre de l'icône. */
  readonly x: number;
  readonly y: number;
  /** Règle mise en avant après un refus (F-JEU-20). */
  readonly highlighted?: boolean;
  /**
   * Règle respectée par une section révélée (Résolution) : contour vert et
   * coche, pour ne pas dépendre de la couleur (NF-ACC-01).
   */
  readonly satisfied?: boolean;
}

/**
 * Icône d'une règle, avec son étiquette courte.
 *
 * La phrase complète sert de nom accessible (aria-label) et de texte au
 * survol (<title>, affiché par le navigateur). C'est ici que l'icône dessinée
 * à la main remplacera le cadre provisoire, avec une <image> par type de
 * règle : rien d'autre ne change.
 */
export function RuleIcon({
  rule,
  x,
  y,
  highlighted = false,
  satisfied = false,
}: RuleIconProps) {
  const intl = useIntl();
  const className = [
    "rule-icon",
    `rule-icon--${rule.kind}`,
    highlighted ? "rule-icon--highlighted" : "",
    satisfied ? "rule-icon--satisfied" : "",
  ]
    .filter(Boolean)
    .join(" ");
  const transform = `translate(${String(x)} ${String(y)})`;
  const label = satisfied
    ? intl.formatMessage(
        { id: "clock.rule.satisfied" },
        { rule: rule.description },
      )
    : rule.description;
  return (
    <g
      className={className}
      transform={transform}
      role="img"
      aria-label={label}
    >
      <title>{label}</title>
      {/* Groupe intérieur : c'est lui qui grossit quand la règle est mise en
          avant, autour du centre de l'icône. */}
      <g className="rule-icon__body">
        <rect
          className="rule-icon__frame"
          x={-RULE_ICON_WIDTH / 2}
          y={-RULE_ICON_HEIGHT / 2}
          width={RULE_ICON_WIDTH}
          height={RULE_ICON_HEIGHT}
          rx={1.5}
        />
        {/* Avec une famille, l'étiquette laisse la place à son symbole, à
          l'intérieur du cadre pour ne pas déborder sur l'icône voisine. */}
        <text
          className="rule-icon__label"
          x={rule.family === undefined ? 0 : -1.6}
          dominantBaseline="central"
        >
          {rule.label}
        </text>
        {rule.family === undefined ? null : (
          <FamilyGlyph
            family={rule.family}
            x={RULE_ICON_WIDTH / 2 - 2}
            y={0}
            size={3.2}
          />
        )}
      </g>
      {satisfied ? (
        <g className="rule-icon__check" transform={CHECK_POSITION}>
          <circle r={1.9} />
          <text dominantBaseline="central">
            {intl.formatMessage({ id: "clock.rule.check" })}
          </text>
        </g>
      ) : null}
    </g>
  );
}
