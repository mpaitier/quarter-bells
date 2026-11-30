// Distribution en cours (issue #40) : les cartes qui arrivent dans une main
// partent du paquet. Sans fournisseur (atelier, écrans hors Pose), rien ne
// s'anime.

import { createContext } from "react";

export interface DealOrigin {
  /** Position du paquet à l'écran, d'où partent les cartes. */
  readonly origin: () => DOMRect | undefined;
}

export const DealContext = createContext<DealOrigin | undefined>(undefined);
