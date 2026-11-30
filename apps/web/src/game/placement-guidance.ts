// Guidage de la pose (issue #37, F-JEU-08 et F-JEU-20) : ce que l'écran
// signale au joueur, calculé uniquement à partir de sa vue. Le moteur dit
// quelles poses sont permises (listPlacementOptions, ADR 0016) ; ce module
// le traduit en sections à signaler et cartes à faire briller. Les règles à
// mettre en avant après un refus viennent de clock/violated-rules.ts.

import type { PlacingTrialView, PlayerView } from "@quarter-bells/protocol";
import {
  listPlacementOptions,
  type CardId,
  type Clock,
} from "@quarter-bells/rules";

/** Les options de pose du joueur, depuis sa vue. */
function optionsOf(clock: Clock, trial: PlacingTrialView) {
  return listPlacementOptions(clock, trial.placements, trial.ownSeat.hand);
}

/** Sections où la carte choisie serait refusée. */
export function forbiddenSections(
  view: PlayerView & { readonly trial: PlacingTrialView },
  cardId: CardId,
): ReadonlySet<number> {
  return new Set(
    optionsOf(view.clock, view.trial)
      .filter((option) => option.cardId === cardId && !option.permitted)
      .map((option) => option.sectionIndex),
  );
}

/** Cartes de la main qui ont au moins une pose permise : celles qui brillent. */
export function playableCards(
  view: PlayerView & { readonly trial: PlacingTrialView },
): ReadonlySet<CardId> {
  return new Set(
    optionsOf(view.clock, view.trial)
      .filter((option) => option.permitted)
      .map((option) => option.cardId),
  );
}
