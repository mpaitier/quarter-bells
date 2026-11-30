import type { Card, CardId } from "../cards/card.js";
import type { Clock } from "../clocks/clock.js";
import { SECTION_INDEXES } from "../clocks/section.js";
import type { PublicPlacement } from "../placements/placement.js";
import type { Violation } from "../rule-checks/violation.js";
import {
  evaluatePlacement,
  isKnownBoundViolation,
} from "./evaluate-placement.js";

/** Règles de l'horloge lues par l'évaluation. */
type ClockRules = Pick<Clock, "sections" | "clockRules" | "noMaxSum">;

/**
 * Une pose envisageable : une carte de la main devant une section, et ce que
 * le moteur en dit.
 *
 * La face n'y figure pas : elle ne change pas l'évaluation (le joueur connaît
 * la valeur de sa carte même posée face cachée). Poser face visible dépend
 * seulement des bougies restantes, que l'appelant lit avec availableCandles.
 */
export interface PlacementOption {
  readonly cardId: CardId;
  readonly sectionIndex: number;
  /** L'épreuve accepterait cette pose. */
  readonly permitted: boolean;
  /**
   * Toutes les violations de la pose, triées comme celles d'evaluatePlacement.
   * Une pose permise peut en avoir : ce sont alors des bornes connues que le
   * joueur est contraint de franchir (ADR 0011), et l'épreuve échouera à la
   * Résolution. Le client peut s'en servir pour avertir le joueur.
   */
  readonly violations: readonly Violation[];
}

/**
 * Liste les poses du joueur dont c'est le tour : chaque carte de sa main
 * devant chaque section, permise ou non (F-JEU-08).
 *
 * Applique l'exception de l'ADR 0011 : quand aucune pose n'est entièrement
 * permise, une pose refusée seulement par des bornes hautes connues devient
 * permise. Les contraintes de pose (firstPlacements) ne cèdent jamais.
 *
 * Ne lit que des informations publiques et la main du joueur (ADR 0016) : le
 * client l'appelle avec sa vue, le serveur avec l'état complet. Ne vérifie ni
 * le tour, ni la phase : c'est le rôle de l'épreuve.
 *
 * @param placements pose déjà faite, dans l'ordre des poses
 * @param hand cartes jouables du joueur (sans la réserve)
 * @returns une option par carte et par section : cartes dans l'ordre de la
 * main, puis sections de 0 à 5 ; liste vide si la main est vide
 */
export function listPlacementOptions(
  clock: ClockRules,
  placements: readonly PublicPlacement[],
  hand: readonly Card[],
): PlacementOption[] {
  // Première passe : les violations de chaque pose, sans exception.
  const evaluated = hand.flatMap((card) =>
    SECTION_INDEXES.map((sectionIndex) => ({
      cardId: card.id,
      sectionIndex,
      violations: violationsOf(clock, placements, card, sectionIndex),
    })),
  );

  // L'exception ne dépend que de l'ensemble des poses : on la calcule une
  // fois, pas pour chaque option.
  const someFullyPermitted = evaluated.some(
    (option) => option.violations.length === 0,
  );

  // Seconde passe : la décision, qui a besoin de toutes les évaluations.
  return evaluated.map((option) => ({
    ...option,
    permitted: decide(option.violations, () => someFullyPermitted),
  }));
}

/**
 * L'option d'une seule pose, sans évaluer les autres quand ce n'est pas
 * nécessaire : même résultat que l'élément correspondant de
 * listPlacementOptions.
 *
 * C'est ce qu'appelle l'épreuve à chaque pose. Une pose sans violation est
 * permise sans regarder le reste de la main ; les autres poses ne sont
 * évaluées que si celle-ci n'enfreint que des bornes connues, et seulement
 * jusqu'à en trouver une entièrement permise. Évaluer toute la main à chaque
 * pose multipliait le coût d'une action par le nombre d'options (jusqu'à 36).
 *
 * Avec `ignoreKnownBounds` (guidage désactivé par le joueur, ADR 0019), les
 * bornes connues ne refusent plus rien : seules les contraintes de pose
 * comptent, et le reste de la main n'a pas à être évalué.
 *
 * Interne au paquet : le client a besoin de toutes les options pour guider
 * le joueur, il appelle listPlacementOptions.
 */
export function evaluatePlacementOption(
  clock: ClockRules,
  placements: readonly PublicPlacement[],
  hand: readonly Card[],
  card: Card,
  sectionIndex: number,
  { ignoreKnownBounds = false }: { readonly ignoreKnownBounds?: boolean } = {},
): PlacementOption {
  const violations = violationsOf(clock, placements, card, sectionIndex);
  if (ignoreKnownBounds) {
    return {
      cardId: card.id,
      sectionIndex,
      violations,
      permitted: violations.every(isKnownBoundViolation),
    };
  }
  return {
    cardId: card.id,
    sectionIndex,
    violations,
    permitted: decide(violations, () =>
      hand.some((candidate) =>
        SECTION_INDEXES.some(
          (candidateSection) =>
            violationsOf(clock, placements, candidate, candidateSection)
              .length === 0,
        ),
      ),
    ),
  };
}

/**
 * Violations d'une pose. Seule la pose face cachée est évaluée : la face ne
 * change rien, le joueur connaît la valeur de sa carte.
 */
function violationsOf(
  clock: ClockRules,
  placements: readonly PublicPlacement[],
  card: Card,
  sectionIndex: number,
): readonly Violation[] {
  return evaluatePlacement(clock, placements, {
    sectionIndex,
    card,
    faceUp: false,
  });
}

/**
 * Décision de l'ADR 0011, écrite à un seul endroit : une pose sans violation
 * est permise ; une pose qui n'enfreint que des bornes connues l'est aussi
 * quand aucune pose de la main n'est entièrement permise. Les contraintes de
 * pose (firstPlacements) ne cèdent jamais.
 *
 * @param someFullyPermitted appelée seulement si la réponse en dépend
 */
function decide(
  violations: readonly Violation[],
  someFullyPermitted: () => boolean,
): boolean {
  if (violations.length === 0) {
    return true;
  }
  return violations.every(isKnownBoundViolation) && !someFullyPermitted();
}
