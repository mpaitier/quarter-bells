import type { PlayerView } from "@quarter-bells/protocol";
import { FormattedMessage } from "react-intl";

import { usePlayerView } from "../gateway/use-game-gateway";
import { SettingsPanel } from "../settings/settings-panel";
import { PhaseScreen } from "./phase-screen";
import { PlacementScreen } from "./placement-screen";
import { ResolutionScreen } from "./resolution-screen";

/**
 * Écran de jeu : il ne connaît que la vue de son joueur et la passerelle
 * (ADR 0017). Le même écran servira au J3, branché sur le serveur.
 */
export function GameScreen() {
  const view = usePlayerView();
  if (view === undefined) {
    return (
      <p className="game-screen__waiting" role="status">
        <FormattedMessage id="game.waiting" />
      </p>
    );
  }
  return (
    <>
      <SettingsPanel />
      <PhaseView view={view} />
    </>
  );
}

interface PhaseViewProps {
  readonly view: PlayerView;
}

/** L'écran de la phase en cours. */
function PhaseView({ view }: PhaseViewProps) {
  switch (view.phase) {
    case "placement":
      return <PlacementScreen view={view} />;
    case "succeeded":
    case "failed":
    case "runLost":
      return <ResolutionScreen view={view} />;
    case "announcing":
    case "discussion":
    case "chapterCompleted":
    case "completed":
    case "ended":
      return <PhaseScreen view={view} />;
  }
}
