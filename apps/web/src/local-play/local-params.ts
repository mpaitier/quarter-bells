// Paramètres d'adresse du mode local (issue #44) : « /?seed=42&players=2 »
// fixe la graine et le nombre de joueurs de la première partie. Les tests
// de bout en bout s'en servent pour jouer une distribution connue.

import {
  MAX_SEED,
  isPlayerCount,
  type PlayerCount,
} from "@quarter-bells/rules";

export interface LocalParams {
  readonly seed?: number;
  readonly playerCount?: PlayerCount;
}

/**
 * Lit la graine et le nombre de joueurs dans la partie « ?… » d'une
 * adresse. Une valeur absente ou invalide est ignorée : la partie garde son
 * comportement par défaut plutôt que de refuser de s'ouvrir.
 */
export function parseLocalParams(search: string): LocalParams {
  const params = new URLSearchParams(search);
  const seed = integerParam(params, "seed");
  const players = integerParam(params, "players");
  return {
    ...(seed !== undefined && seed <= MAX_SEED ? { seed } : {}),
    ...(isPlayerCount(players) ? { playerCount: players } : {}),
  };
}

/** Un entier positif ou nul écrit en chiffres décimaux, sinon undefined. */
function integerParam(
  params: URLSearchParams,
  name: string,
): number | undefined {
  const raw = params.get(name);
  return raw !== null && /^\d+$/.test(raw) ? Number(raw) : undefined;
}
