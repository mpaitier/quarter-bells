// Places autour de la table (issue #40) : le joueur qui regarde est en bas,
// les autres suivent l'ordre de passage dans le sens des aiguilles d'une
// montre, à intervalles égaux. Face à face à 2, tous les 120° à 3, tous les
// 90° à 4. À l'écran, chaque angle devient une case de la grille de la
// table (seatArea).

import type { PlayerId } from "@quarter-bells/rules";

export interface TableSeat {
  readonly player: PlayerId;
  /** Angle en degrés, depuis le haut, dans le sens des aiguilles d'une montre. */
  readonly angle: number;
}

/** Angle du joueur qui regarde : en bas de l'écran. */
const VIEWER_ANGLE = 180;

/**
 * Les places de tous les joueurs, en commençant par celui qui regarde. Le
 * suivant dans l'ordre de passage est à sa gauche à l'écran, comme le tour
 * qui passe autour d'une vraie table.
 */
export function tableSeats(
  turnOrder: readonly PlayerId[],
  viewer: PlayerId,
): readonly TableSeat[] {
  const start = Math.max(turnOrder.indexOf(viewer), 0);
  const step = 360 / turnOrder.length;
  return turnOrder.map((_player, offset) => {
    const player = turnOrder[(start + offset) % turnOrder.length] ?? viewer;
    return { player, angle: (VIEWER_ANGLE + offset * step) % 360 };
  });
}

/**
 * Case de la table où s'assoit un joueur, autour de l'horloge. La table est
 * une grille : l'horloge a sa case, chaque place la sienne, si bien qu'une
 * main ne peut jamais recouvrir les cartes posées devant l'horloge.
 */
export type SeatArea = "top" | "top-left" | "top-right" | "left" | "right";

/**
 * La case d'une place, d'après son angle : en face (0°), sur les côtés
 * (90° et 270°), ou dans un coin du haut entre les deux (à 3 joueurs,
 * 60° et 300°).
 */
export function seatArea(angle: number): SeatArea {
  if (angle === 90) {
    return "right";
  }
  if (angle === 270) {
    return "left";
  }
  if (angle > 0 && angle < 90) {
    return "top-right";
  }
  if (angle > 270 && angle < 360) {
    return "top-left";
  }
  return "top";
}
