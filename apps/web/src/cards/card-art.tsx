import type { CardFamily } from "@quarter-bells/rules";

import { FamilyGlyph } from "./family-glyph";
import "./cards.css";

/** Largeur d'une carte, en unités SVG. Les cartes ont le format 7 × 10. */
export const CARD_WIDTH = 7;

/** Hauteur d'une carte, en unités SVG. */
export const CARD_HEIGHT = 10;

interface CardArtProps {
  readonly family: CardFamily;
  /** Valeur de la carte, si le joueur la connaît. Sans valeur : le dos. */
  readonly value?: number | undefined;
  /**
   * Carte posée face cachée par ce joueur : il en connaît la valeur, mais la
   * carte reste marquée comme cachée pour les autres (F-JEU-11).
   */
  readonly placedFaceDown?: boolean;
}

/**
 * Dessin d'une carte, de CARD_WIDTH × CARD_HEIGHT unités, coin supérieur
 * gauche à l'origine. Fragment SVG partagé par l'horloge (cartes posées) et
 * par les mains (cartes en main) : une carte a le même aspect partout.
 *
 * - Recto : fond crème, contour de la couleur de la famille, nombre en haut
 *   à gauche (lisible quand les cartes se chevauchent) et symbole au centre.
 * - Dos : fond de la couleur de la famille et symbole au centre ; la famille
 *   se reconnaît, la valeur reste cachée.
 *
 * Toujours décoratif : le nom accessible est porté par l'élément parent.
 * Formes provisoires, que les dessins de #56 remplaceront.
 */
export function CardArt({
  family,
  value,
  placedFaceDown = false,
}: CardArtProps) {
  const side = value === undefined ? "back" : "front";
  const className = [
    "card-art",
    `card-art--${family}`,
    `card-art--${side}`,
    // Le marquage ne concerne qu'un recto : une carte vue de dos est déjà
    // cachée, et n'est pas celle du joueur.
    placedFaceDown && side === "front" ? "card-art--placed-face-down" : "",
  ]
    .filter((name) => name !== "")
    .join(" ");

  return (
    <g className={className} aria-hidden="true">
      <rect
        className="card-art__body"
        width={CARD_WIDTH}
        height={CARD_HEIGHT}
        rx={0.8}
      />
      {value === undefined ? (
        <>
          <rect
            className="card-art__inner"
            x={0.7}
            y={0.7}
            width={CARD_WIDTH - 1.4}
            height={CARD_HEIGHT - 1.4}
            rx={0.4}
          />
          <FamilyGlyph
            family={family}
            x={CARD_WIDTH / 2}
            y={CARD_HEIGHT / 2}
            size={4.4}
          />
        </>
      ) : (
        <>
          <text
            className="card-art__value"
            x={0.9}
            y={0.8}
            dominantBaseline="hanging"
          >
            {value}
          </text>
          <FamilyGlyph
            family={family}
            x={CARD_WIDTH / 2}
            y={CARD_HEIGHT * 0.64}
            size={4}
          />
        </>
      )}
    </g>
  );
}
