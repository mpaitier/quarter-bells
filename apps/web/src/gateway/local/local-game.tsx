import type { GameSetup } from "@quarter-bells/game";
import type { PlayerView } from "@quarter-bells/protocol";
import type { PlayerId } from "@quarter-bells/rules";
import { useEffect, useState, type ReactNode } from "react";

import { GameGatewayProvider } from "../game-gateway-provider";
import { useGatewayView } from "../use-game-gateway";
import { HandoffScreen } from "./handoff-screen";
import { LocalEndScreen } from "./local-end-screen";
import { createLocalGameSession } from "./local-game-session";

interface LocalGameProps {
  readonly setup: GameSetup;
  /**
   * L'écran de jeu, rendu pour le joueur affiché. Il ne sait pas qu'il joue
   * en local : il ne voit que la passerelle de ce joueur.
   */
  readonly children: ReactNode;
  /** Outils propres au mode local, rendus au-dessus de l'écran de jeu. */
  readonly toolbar?: (controls: LocalControls) => ReactNode;
  /** Lance une nouvelle partie, depuis l'écran de fin du mode local. */
  readonly onNewGame: () => void;
}

/** Ce que le mode local permet en plus de l'écran de jeu. */
export interface LocalControls {
  /** Tous les joueurs se déclarent prêts, chacun par sa passerelle. */
  readonly everyoneReady: () => void;
  /**
   * La partie attend que tous se déclarent prêts : Discussion, révélation
   * de la Résolution (ADR 0021) ou fin de chapitre. everyoneReady a un
   * effet.
   */
  readonly awaitingReady: boolean;
  /**
   * Joueur dont l'écran est affiché hors de la Pose. Au J3, chacun clique
   * « Prêt » sur son appareil ; en local, on choisit pour qui on clique.
   */
  readonly shownPlayer: PlayerId;
  readonly showPlayer: (player: PlayerId) => void;
  /** Hors de la Pose : le joueur affiché se choisit. */
  readonly canChoosePlayer: boolean;
  /** Les joueurs de la partie, dans l'ordre de passage. */
  readonly players: readonly PlayerId[];
}

/**
 * Partie locale du J2 : tous les joueurs partagent l'écran (roadmap.md).
 * L'écran montre la vue du joueur dont c'est le tour pendant la Pose, et
 * celle du joueur choisi dans la barre d'outils le reste du temps (l'hôte
 * par défaut). Changer de joueur remonte l'écran de jeu :
 * rien de la sélection d'un joueur ne passe au suivant.
 *
 * Avant chaque tour de la Pose, un écran de passage cache la table : le
 * joueur suivant prend l'appareil et révèle sa main lui-même (issue #38).
 */
export function LocalGame({
  setup,
  children,
  toolbar,
  onNewGame,
}: LocalGameProps) {
  // Une session par configuration : la créer dans un état initial, pas à
  // chaque rendu.
  const [session] = useState(() => createLocalGameSession(setup));
  const host = session.gatewayFor(setup.host);
  const hostView = useGatewayView(host);
  const [shownPlayer, setShownPlayer] = useState<PlayerId>(setup.host);
  // Pendant la Pose, c'est toujours le joueur du tour.
  const active: PlayerId =
    hostView?.phase === "placement"
      ? hostView.trial.currentPlayer
      : shownPlayer;

  // Le joueur du tour a révélé sa main. Remis à faux à chaque nouveau tour :
  // un autre joueur doit poser, ou une Pose commence (première épreuve,
  // horloge suivante, nouvelle tentative).
  const [revealed, setRevealed] = useState(false);
  useEffect(() => {
    let previous = host.getView();
    return host.subscribe((event) => {
      // Un refus ne change pas la vue : seul un changement de vue peut
      // ouvrir un nouveau tour.
      if (event.type === "viewChanged") {
        const next = event.view;
        const newTurn =
          next.phase === "placement" &&
          (previous?.phase !== "placement" ||
            previous.trial.currentPlayer !== next.trial.currentPlayer);
        if (newTurn) {
          setRevealed(false);
        }
        previous = next;
      }
    });
  }, [host]);
  const handoff = hostView?.phase === "placement" && !revealed;

  const controls: LocalControls = {
    awaitingReady: awaitingReady(hostView),
    shownPlayer,
    showPlayer: setShownPlayer,
    // Ni pendant la Pose (c'est le joueur du tour), ni une fois la partie
    // finie (l'écran de fin est le même pour tous).
    canChoosePlayer:
      hostView !== undefined &&
      hostView.phase !== "placement" &&
      hostView.phase !== "completed" &&
      hostView.phase !== "ended",
    players: setup.turnOrder,
    everyoneReady: () => {
      for (const player of setup.turnOrder) {
        session.gatewayFor(player).send({ type: "setReady", ready: true });
      }
    },
  };

  return (
    <>
      {toolbar?.(controls)}
      {hostView?.phase === "completed" || hostView?.phase === "ended" ? (
        <LocalEndScreen ending={hostView.phase} onNewGame={onNewGame} />
      ) : handoff ? (
        <HandoffScreen
          player={active}
          onReveal={() => {
            setRevealed(true);
          }}
        />
      ) : (
        <GameGatewayProvider key={active} gateway={session.gatewayFor(active)}>
          {children}
        </GameGatewayProvider>
      )}
    </>
  );
}

/** La partie attend que tous les joueurs se déclarent prêts. */
function awaitingReady(view: PlayerView | undefined): boolean {
  switch (view?.phase) {
    case "discussion":
    case "chapterCompleted":
      return true;
    case "succeeded":
    case "failed":
    case "runLost":
      return view.revealedSections < view.trial.resolution.sections.length;
    case "announcing":
    case "placement":
    case "completed":
    case "ended":
    case undefined:
      return false;
  }
}
