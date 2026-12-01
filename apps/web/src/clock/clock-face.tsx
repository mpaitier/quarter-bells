import type { PlacedCard } from "@quarter-bells/protocol";
import type { Clock } from "@quarter-bells/rules";
import { useIntl } from "react-intl";

import {
  CENTER,
  DIAL_RADIUS,
  NEEDLE_LENGTH,
  SECTION_SPAN,
  VIEWBOX_SIZE,
  cardsAnchor,
  pointAt,
  rowOffset,
  rulePosition,
  sectionCenterAngle,
  sectionHour,
  sectionWedgePath,
  separatorAngles,
  sumAnchor,
} from "./clock-geometry";
import { CARD_WIDTH } from "../cards/card-art";
import { PlacedCardIcon } from "./placed-card-icon";
import { RULE_ICON_WIDTH, RuleIcon } from "./rule-icon";
import { describeClockRules, describeSectionRule } from "./rule-text";
import { clockRuleKey, sectionRuleKey } from "./rule-keys";
import "./clock-face.css";

/** Écart entre deux icônes de la rangée des règles de l'horloge. */
const CLOCK_RULE_STEP = RULE_ICON_WIDTH + 1;

/**
 * Décalage entre deux cartes d'une pile : chaque carte recouvre la
 * précédente, en laissant voir son nombre et le symbole de sa famille.
 */
const CARD_STEP = CARD_WIDTH * 0.75;

/** Coin où sont rangées les règles de toute l'horloge. */
const CLOCK_RULES_ORIGIN = { x: 8, y: 7 };

/** Rayon du pivot de l'aiguille. */
const PIVOT_RADIUS = 2.5;

interface ClockFaceProps {
  readonly clock: Clock;
  /** Section que pointe l'aiguille. */
  readonly startSection: number;
  /** Cartes posées, dans l'ordre de pose. Vide avant la Pose. */
  readonly placements: readonly PlacedCard[];
  /**
   * Choix d'une section pour poser la carte sélectionnée. Sans gestionnaire,
   * l'horloge n'est qu'affichée ; avec, chaque section devient un bouton,
   * au clic comme au clavier (Tab, puis Entrée ou Espace).
   */
  readonly onSelectSection?: (sectionIndex: number) => void;
  /** Sections signalées interdites pour la carte sélectionnée (F-JEU-08). */
  readonly forbiddenSections?: ReadonlySet<number>;
  /** Règles mises en avant après un refus (clés de rule-keys.ts). */
  readonly highlightedRules?: ReadonlySet<string>;
  /** Règles respectées par les sections révélées (clés de rule-keys.ts). */
  readonly satisfiedRules?: ReadonlySet<string>;
  /**
   * Somme de chaque section, une fois toutes les cartes révélées
   * (F-JEU-12). Absente pendant la Pose : les cartes cachées n'ont pas de
   * valeur publique.
   */
  readonly sectionSums?: ReadonlyMap<number, SectionSum>;
  /**
   * Sections parcourues par l'aiguille depuis la section de départ, dans le
   * sens horaire (révélation, F-JEU-12). Le compte n'est jamais ramené à 6 :
   * l'aiguille tourne toujours dans le même sens.
   */
  readonly needleTurns?: number;
  /** Section en train d'être révélée : ses cartes se retournent. */
  readonly revealingSection?: number | undefined;
  /**
   * Animations de la révélation (aiguille, cartes, somme). Sans elles,
   * l'horloge montre directement l'état final : animation passée, ou
   * mouvements réduits (NF-ACC-02).
   */
  readonly animated?: boolean;
}

/** Somme d'une section à la Résolution. */
export interface SectionSum {
  readonly value: number;
  /** La section respecte l'ordre croissant depuis la section précédente. */
  readonly ascending: boolean;
}

const NO_SECTIONS: ReadonlySet<number> = new Set();
const NO_RULES: ReadonlySet<string> = new Set();

/**
 * Une horloge : cadran, aiguille, règles de chaque section, règles de
 * l'horloge et cartes posées (issue #35).
 *
 * Le composant ne reçoit que des données. Il ne connaît ni la passerelle ni
 * le moteur : c'est l'écran de jeu qui lui passe l'horloge et les cartes de
 * la vue du joueur.
 *
 * Tout est dessiné dans un seul SVG (ADR 0012) dont le viewBox s'adapte à
 * la place disponible. Chaque section est un groupe nommé pour les lecteurs
 * d'écran, qui parcourent les sections dans l'ordre de leur index.
 */
export function ClockFace({
  clock,
  startSection,
  placements,
  onSelectSection,
  forbiddenSections = NO_SECTIONS,
  highlightedRules = NO_RULES,
  satisfiedRules = NO_RULES,
  sectionSums,
  needleTurns = 0,
  revealingSection,
  animated = false,
}: ClockFaceProps) {
  const intl = useIntl();
  const clockRules = describeClockRules(intl, clock.noMaxSum, clock.clockRules);
  const viewBox = `0 0 ${String(VIEWBOX_SIZE)} ${String(VIEWBOX_SIZE)}`;
  const needleTip = pointAt(0, NEEDLE_LENGTH);
  // Rotation en CSS plutôt qu'en attribut SVG : elle peut alors s'animer.
  const needleAngle =
    sectionCenterAngle(startSection) + needleTurns * SECTION_SPAN;
  const needleStyle = { transform: "rotate(" + String(needleAngle) + "deg)" };

  return (
    <svg
      className={animated ? "clock-face clock-face--animated" : "clock-face"}
      viewBox={viewBox}
      role="group"
      aria-label={intl.formatMessage({ id: "clock.label" })}
    >
      <g className="clock-face__dial" aria-hidden="true">
        <circle cx={CENTER.x} cy={CENTER.y} r={DIAL_RADIUS} />
        {separatorAngles().map((angle) => {
          const end = pointAt(angle, DIAL_RADIUS);
          return (
            <line
              key={angle}
              x1={CENTER.x}
              y1={CENTER.y}
              x2={end.x}
              y2={end.y}
            />
          );
        })}
      </g>

      {/* L'aiguille passe sous les icônes : elle pointe souvent une
          section qui porte des règles, et ne doit pas les masquer. */}
      <g className="clock-face__needle" style={needleStyle} aria-hidden="true">
        <line x1={CENTER.x} y1={CENTER.y} x2={needleTip.x} y2={needleTip.y} />
        <circle cx={CENTER.x} cy={CENTER.y} r={PIVOT_RADIUS} />
      </g>

      {clock.sections.map((section) => {
        const hour = sectionHour(section.index);
        const cardsAt = cardsAnchor(section.index);
        const rules = section.rules.map((rule) =>
          describeSectionRule(intl, rule),
        );
        const cards = placements.filter(
          (placed) => placed.sectionIndex === section.index,
        );
        const sum = sectionSums?.get(section.index);
        return (
          <g
            key={section.index}
            className={
              section.index === revealingSection
                ? "clock-face__section clock-face__section--revealing"
                : "clock-face__section"
            }
            role="group"
            aria-label={intl.formatMessage(
              {
                id:
                  section.index === startSection
                    ? "clock.section.startLabel"
                    : "clock.section.label",
              },
              { hour },
            )}
          >
            {rules.map((rule, position) => {
              const at = rulePosition(section.index, position, rules.length);
              return (
                <RuleIcon
                  // Une section peut porter deux règles du même type : la
                  // position les distingue, et la liste ne change jamais.
                  key={position}
                  rule={rule}
                  x={at.x}
                  y={at.y}
                  highlighted={highlightedRules.has(
                    sectionRuleKey(section.index, position),
                  )}
                  satisfied={satisfiedRules.has(
                    sectionRuleKey(section.index, position),
                  )}
                />
              );
            })}
            <g
              role="group"
              aria-label={intl.formatMessage(
                { id: "clock.section.cards" },
                { count: cards.length },
              )}
            >
              {cards.map((placed, position) => (
                <PlacedCardIcon
                  // Les cartes d'une section ne font que s'ajouter, dans
                  // l'ordre de pose : la position est stable.
                  key={position}
                  placed={placed}
                  x={cardsAt.x + rowOffset(position, cards.length, CARD_STEP)}
                  y={cardsAt.y}
                />
              ))}
            </g>
            {sum === undefined ? null : (
              <SumBadge sectionIndex={section.index} sum={sum} />
            )}
            {onSelectSection === undefined ? null : (
              <SectionTarget
                sectionIndex={section.index}
                label={intl.formatMessage(
                  {
                    id: forbiddenSections.has(section.index)
                      ? "clock.section.placeForbidden"
                      : "clock.section.place",
                  },
                  { hour },
                )}
                rules={rules.map((rule) => rule.description)}
                forbidden={forbiddenSections.has(section.index)}
                onSelect={onSelectSection}
              />
            )}
          </g>
        );
      })}

      {clockRules.length === 0 ? null : (
        <g
          className="clock-face__clock-rules"
          role="group"
          aria-label={intl.formatMessage({ id: "clock.clockRules.label" })}
        >
          {clockRules.map((rule, position) => (
            <RuleIcon
              key={position}
              rule={rule}
              x={CLOCK_RULES_ORIGIN.x + position * CLOCK_RULE_STEP}
              y={CLOCK_RULES_ORIGIN.y}
              highlighted={highlightedRules.has(
                // Le plafond levé passe avant les règles centrales.
                clockRuleKey(position - (clock.noMaxSum ? 1 : 0)),
              )}
              satisfied={satisfiedRules.has(
                clockRuleKey(position - (clock.noMaxSum ? 1 : 0)),
              )}
            />
          ))}
        </g>
      )}
    </svg>
  );
}

interface SectionTargetProps {
  readonly sectionIndex: number;
  readonly label: string;
  /** Phrases des règles de la section, rappelées au survol. */
  readonly rules: readonly string[];
  readonly forbidden: boolean;
  readonly onSelect: (sectionIndex: number) => void;
}

/**
 * Zone cliquable d'une section pendant la Pose : tout le secteur du cadran.
 * Elle passe au-dessus des icônes, dont elle reprend les phrases dans son
 * texte au survol pour que le joueur garde les règles sous les yeux.
 */
function SectionTarget({
  sectionIndex,
  label,
  rules,
  forbidden,
  onSelect,
}: SectionTargetProps) {
  const className = forbidden
    ? "clock-face__target clock-face__target--forbidden"
    : "clock-face__target";
  return (
    <path
      className={className}
      d={sectionWedgePath(sectionIndex)}
      role="button"
      tabIndex={0}
      aria-label={label}
      onClick={() => {
        onSelect(sectionIndex);
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          // Espace ferait défiler la page.
          event.preventDefault();
          onSelect(sectionIndex);
        }
      }}
    >
      <title>{[label, ...rules].join("\n")}</title>
    </path>
  );
}

/** Taille de la pastille de somme, dans le repère du viewBox. */
const SUM_WIDTH = 13;
const SUM_HEIGHT = 6;

interface SumBadgeProps {
  readonly sectionIndex: number;
  readonly sum: SectionSum;
}

/**
 * Somme d'une section, à côté de sa pile de cartes. Verte si l'ordre
 * croissant est respecté, rouge sinon (F-JEU-12) ; le contour en pointillé
 * et le nom accessible disent la même chose sans la couleur (NF-ACC-01).
 */
function SumBadge({ sectionIndex, sum }: SumBadgeProps) {
  const intl = useIntl();
  const at = sumAnchor(sectionIndex);
  const label = intl.formatMessage(
    { id: sum.ascending ? "clock.sum.ascending" : "clock.sum.descending" },
    { value: sum.value },
  );
  const className = sum.ascending
    ? "section-sum section-sum--ascending"
    : "section-sum section-sum--descending";
  const transform = `translate(${String(at.x)} ${String(at.y)})`;
  return (
    <g
      className={className}
      transform={transform}
      role="img"
      aria-label={label}
    >
      <title>{label}</title>
      {/* Groupe à part, pour la même raison que les cartes posées : la
          somme apparaît sans perdre sa place. */}
      <g className="section-sum__body">
        <rect
          x={-SUM_WIDTH / 2}
          y={-SUM_HEIGHT / 2}
          width={SUM_WIDTH}
          height={SUM_HEIGHT}
          rx={3}
        />
        <text dominantBaseline="central">
          {intl.formatMessage(
            {
              id: sum.ascending
                ? "clock.sum.text.ascending"
                : "clock.sum.text.descending",
            },
            { value: sum.value },
          )}
        </text>
      </g>
    </g>
  );
}
