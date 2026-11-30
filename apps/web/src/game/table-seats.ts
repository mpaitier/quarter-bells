// Places autour de la table (issue #40) : le joueur qui regarde est en bas,
// les autres suivent l'ordre de passage dans le sens des aiguilles d'une
// montre, à intervalles égaux. Face à face à 2, tous les 120° à 3, tous les
// 90° à 4.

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

/** Rayon du cercle des places, en pourcentage de la table. */
const SEAT_RADIUS = 40;

/** Centre d'une place, en pourcentage de la largeur et de la hauteur de la table. */
export interface SeatPosition {
  readonly left: number;
  readonly top: number;
}

/**
 * Centre d'une place sur la table. Le cercle suit la forme de la table :
 * sur un écran large, les places de côté s'écartent de l'horloge.
 */
export function seatPosition(angle: number): SeatPosition {
  const radians = (angle * Math.PI) / 180;
  // Arrondi au centième : évite les -0 et les 1e-15 dans le style.
  const round = (value: number) => Math.round(value * 100) / 100 + 0;
  return {
    left: round(50 + SEAT_RADIUS * Math.sin(radians)),
    top: round(50 - SEAT_RADIUS * Math.cos(radians)),
  };
}
