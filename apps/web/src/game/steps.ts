// Étapes d'une épreuve, telles que l'écran les montre (F-JEU-02).

import type { PlayerView } from "@quarter-bells/protocol";

/** Les étapes d'une épreuve, dans l'ordre (F-JEU-02). */
export const STEPS = [
  "announcing",
  "discussion",
  "dealing",
  "placement",
  "resolution",
] as const;

export type Step = (typeof STEPS)[number];

/**
 * L'étape d'une phase de la partie. La Distribution n'est pas une phase du
 * moteur : c'est le début de la Pose, le temps de l'animation. Entre deux
 * chapitres et en fin de partie, aucune épreuve n'est en cours.
 */
export function stepOf(phase: PlayerView["phase"]): Step | undefined {
  switch (phase) {
    case "announcing":
    case "discussion":
    case "placement":
      return phase;
    case "succeeded":
    case "failed":
    case "runLost":
      return "resolution";
    case "chapterCompleted":
    case "completed":
    case "ended":
      return undefined;
  }
}
