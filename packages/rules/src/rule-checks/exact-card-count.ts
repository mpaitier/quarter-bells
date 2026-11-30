import type { Static } from "typebox";
import type { ExactCardCountSchema } from "../clocks/rule-schemas.js";
import type { Placement, PublicPlacement } from "../placements/placement.js";
import { countCards } from "./count-cards.js";
import type { ExactCardCountViolation } from "./violation.js";

/** Paramètres d'exactCardCount, déduits du schéma de la règle. */
export type ExactCardCountParams = Static<
  typeof ExactCardCountSchema
>["params"];

/**
 * Vérifie qu'une section contient exactement `params.count` cartes.
 *
 * Sans `params.family`, toutes les cartes de la section comptent. Avec
 * `params.family`, seules les cartes de cette famille comptent : les autres
 * peuvent être présentes sans faire échouer la règle. Pour imposer une
 * composition exacte (2 instant et aucune eternity), l'horloge combine deux
 * règles, l'une avec count 0.
 *
 * Le comptage est celui de countCards, partagé avec minCardCount.
 *
 * @returns la violation, ou undefined si la règle est respectée
 */
export function checkExactCardCount(
  section: number,
  placements: readonly Placement[],
  params: ExactCardCountParams,
): ExactCardCountViolation | undefined {
  const cardCount = countCards(placements, params.family);
  // Clause de garde : le compte est bon, rien à signaler.
  if (cardCount === params.count) {
    return undefined;
  }
  return { kind: "exactCardCount", params, section, cardCount };
}

/**
 * Borne haute connue pendant la Pose (F-JEU-21) : refuse `candidate` si la
 * section dépasserait `params.count` cartes (de la famille, si la règle en
 * vise une).
 *
 * Contrairement à une somme, le nombre de cartes est toujours public : une
 * carte face cachée se compte, et sa famille se voit à son dos. La borne est
 * donc connue même quand la section a des cartes cachées (ADR 0018). Le
 * minimum, lui, attend la Résolution : d'autres cartes peuvent encore venir.
 *
 * Même violation qu'à la Résolution ; `cardCount` y est le nombre qu'aurait
 * la section avec la carte proposée.
 *
 * @param placements pose déjà faite, toutes sections confondues
 * @returns la violation, ou undefined si la pose est permise
 */
export function checkExactCardCountAtPlacement(
  section: number,
  placements: readonly PublicPlacement[],
  candidate: Placement,
  params: ExactCardCountParams,
): ExactCardCountViolation | undefined {
  // Clause de garde : seule la section visée change de nombre de cartes.
  if (candidate.sectionIndex !== section) {
    return undefined;
  }
  const cardCount = countCards(
    [
      ...placements.filter((placement) => placement.sectionIndex === section),
      candidate,
    ],
    params.family,
  );
  if (cardCount <= params.count) {
    return undefined;
  }
  return { kind: "exactCardCount", params, section, cardCount };
}
