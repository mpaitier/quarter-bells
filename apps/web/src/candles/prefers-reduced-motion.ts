// Préférence système de réduction des mouvements (NF-ACC-02).

/**
 * Vrai si le système demande moins d'animations. Sans matchMedia
 * (environnement de test, très vieux navigateur), on considère que oui :
 * mieux vaut une animation manquée qu'une animation imposée.
 */
export function prefersReducedMotion(): boolean {
  if (typeof window.matchMedia !== "function") {
    return true;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
