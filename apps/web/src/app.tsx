import { useState } from "react";
import { FormattedMessage } from "react-intl";
import { parseLocalParams } from "./local-play/local-params";
import { LocalPlay } from "./local-play/local-play";
import { useHash } from "./use-hash";
import { ClockWorkbench } from "./workbench/clock-workbench";

/** Ancre de l'atelier : l'adresse « …/#atelier » l'affiche. */
export const WORKBENCH_HASH = "#atelier";

export function App() {
  const hash = useHash();
  // Lu une fois : la graine ne vaut que pour la première partie.
  const [params] = useState(() => parseLocalParams(window.location.search));
  return (
    <main>
      {/* Titre masqué à l'écran : la table de jeu prend toute la place. Il
          reste le premier repère des lecteurs d'écran. */}
      <h1 className="visually-hidden">
        <FormattedMessage id="app.title" />
      </h1>
      {/* Provisoire : la partie locale du J2, et l'atelier pour vérifier les
          composants à l'œil. Les salles du J3 prendront leur place. */}
      {hash === WORKBENCH_HASH ? (
        <ClockWorkbench />
      ) : (
        <LocalPlay
          initialSeed={params.seed}
          initialPlayerCount={params.playerCount}
        />
      )}
    </main>
  );
}
