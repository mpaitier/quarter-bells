import type { Ref } from "react";

/** Nombre de dos dessinés au plus : assez pour faire un paquet. */
const STACK = 4;

interface DealDeckProps {
  /** Cartes qui restent dans le paquet. */
  readonly remaining: number;
  /** Le paquet, d'où partent les cartes distribuées (DealContext). */
  readonly ref: Ref<HTMLDivElement>;
}

/**
 * Le paquet de la distribution, sur le côté de la table (issue #40). Il
 * s'amincit à mesure que les cartes partent. Purement décoratif : l'étape
 * « Distribution » dit déjà ce qui se passe.
 */
export function DealDeck({ remaining, ref }: DealDeckProps) {
  return (
    <div ref={ref} className="deal-deck" aria-hidden="true">
      {Array.from({ length: Math.min(remaining, STACK) }, (_card, index) => (
        // Des dos tous pareils : l'index suffit.
        <span key={index} className="deal-deck__card" />
      ))}
    </div>
  );
}
