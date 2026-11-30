// Emplacements de bougies à dessiner (F-JEU-09, F-JEU-14) : les bougies de
// base, puis les emplacements de bougies bonus jusqu'au maximum de la salle.
// Module pur : la frise ne fait que dessiner ce qu'il renvoie.

/** Ce que montre un emplacement. */
export type CandleState = "lit" | "spent" | "empty";

export interface CandleSlot {
  readonly kind: "base" | "bonus";
  readonly state: CandleState;
}

export interface CandleCounts {
  /** Bougies de base. Absent avant la distribution : seuls les bonus comptent. */
  readonly base?: number;
  /** Bougies bonus du groupe. */
  readonly bonus: number;
  /** Bougies déjà dépensées pendant la Pose. */
  readonly spent?: number;
  /** Nombre d'emplacements de bougies bonus (option de la salle). */
  readonly maxBonus: number;
}

/**
 * Les emplacements, de gauche à droite : bases, bonus, puis bonus vides.
 *
 * Décision : les bougies se dépensent dans l'ordre, de gauche à droite. Une
 * bougie bonus gagnée à la Résolution s'ajoute ainsi à droite, toujours
 * allumée, sans déplacer celles qui ont été dépensées.
 */
export function candleSlots({
  base = 0,
  bonus,
  spent = 0,
  maxBonus,
}: CandleCounts): readonly CandleSlot[] {
  const owned: CandleSlot[] = [
    ...Array.from({ length: base }, () => ({ kind: "base" as const })),
    ...Array.from({ length: bonus }, () => ({ kind: "bonus" as const })),
  ].map((slot, index) => ({
    ...slot,
    state: index < spent ? "spent" : "lit",
  }));
  const empty = Array.from(
    { length: Math.max(maxBonus - bonus, 0) },
    (): CandleSlot => ({ kind: "bonus", state: "empty" }),
  );
  return [...owned, ...empty];
}
