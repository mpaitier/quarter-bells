import type { CardFamily } from "@quarter-bells/rules";

import { CARD_HEIGHT, CARD_WIDTH, CardArt } from "./card-art";

const VIEWBOX = `0 0 ${String(CARD_WIDTH)} ${String(CARD_HEIGHT)}`;

interface PlayingCardProps {
  readonly family: CardFamily;
  /** Valeur, si le joueur la connaît. Sans valeur, la carte montre son dos. */
  readonly value?: number | undefined;
  /** Nom accessible, préparé par le parent (voir card-label.ts). */
  readonly label: string;
  /** Carte sélectionnée : surélevée, et annoncée comme enfoncée. */
  readonly selected?: boolean;
  /** Carte qui brille : elle a une pose permise, après un refus (F-JEU-20). */
  readonly glowing?: boolean;
  /**
   * Sélection de la carte. Sans gestionnaire, la carte n'est qu'une image :
   * rien ne se passe au clic, et elle n'entre pas dans l'ordre de tabulation.
   */
  readonly onSelect?: () => void;
}

/**
 * Une carte affichée hors de l'horloge, dans une main ou une réserve.
 *
 * Cliquable, c'est un vrai bouton : il se sélectionne au clavier (Tab, puis
 * Entrée ou Espace) et annonce son état avec aria-pressed.
 */
export function PlayingCard({
  family,
  value,
  label,
  selected = false,
  glowing = false,
  onSelect,
}: PlayingCardProps) {
  const art = (
    <svg className="playing-card__art" viewBox={VIEWBOX} aria-hidden="true">
      <CardArt family={family} value={value} />
    </svg>
  );

  if (onSelect === undefined) {
    return (
      <span
        className="playing-card"
        role="img"
        aria-label={label}
        title={label}
      >
        {art}
      </span>
    );
  }

  const className = [
    "playing-card",
    selected ? "playing-card--selected" : "",
    glowing ? "playing-card--glowing" : "",
  ]
    .filter((name) => name !== "")
    .join(" ");
  return (
    <button
      type="button"
      className={className}
      aria-pressed={selected}
      aria-label={label}
      title={label}
      onClick={onSelect}
    >
      {art}
    </button>
  );
}
