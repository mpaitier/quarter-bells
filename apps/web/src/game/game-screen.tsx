import { FormattedMessage } from "react-intl";

import { usePlayerView } from "../gateway/use-game-gateway";
import { SettingsPanel } from "../settings/settings-panel";
import { PhaseScreen } from "./phase-screen";
import { PlacementScreen } from "./placement-screen";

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
      {view.phase === "placement" ? (
        <PlacementScreen view={view} />
      ) : (
        <PhaseScreen view={view} />
      )}
    </>
  );
}
