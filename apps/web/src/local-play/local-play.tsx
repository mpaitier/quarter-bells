import {
  MAX_SEED,
  PLAYER_COUNTS,
  isPlayerCount,
  type PlayerCount,
  type PlayerId,
} from "@quarter-bells/rules";
import { useId, useState } from "react";
import { FormattedMessage, useIntl } from "react-intl";

import { GameScreen } from "../game/game-screen";
import { LocalGame, type LocalControls } from "../gateway/local/local-game";
import { createLocalSetup, localPlayers } from "../gateway/local/local-setup";
import { GameMenu } from "../menu/game-menu";
import { SettingsPanel } from "../settings/settings-panel";
import { TurnOrderPicker } from "../turn-order/turn-order-picker";
import "./local-play.css";

interface LocalPlayProps {
  /** Graine de la première partie. Par défaut, tirée au hasard. */
  readonly initialSeed?: number | undefined;
  /** Nombre de joueurs de la première partie. Par défaut, 3. */
  readonly initialPlayerCount?: PlayerCount | undefined;
  /** Tirage au hasard de l'ordre de passage. Par défaut, Math.random. */
  readonly random?: () => number;
}

/** Une graine au hasard pour une nouvelle partie locale. */
function randomSeed(): number {
  return Math.floor(Math.random() * (MAX_SEED + 1));
}

/**
 * Partie locale du J2 : tous les joueurs à tour de rôle sur le même écran.
 * Ce mode sert au développement et aux tests ; il n'est pas proposé aux
 * joueurs (roadmap.md).
 */
export function LocalPlay({
  initialSeed,
  initialPlayerCount = 3,
  random = Math.random,
}: LocalPlayProps) {
  const intl = useIntl();
  const playersId = useId();
  const shownId = useId();
  const localSectionId = useId();
  const [playerCount, setPlayerCount] =
    useState<PlayerCount>(initialPlayerCount);
  const [seed, setSeed] = useState(() => initialSeed ?? randomSeed());
  // Ordre de passage de la partie, choisi avant de la créer (ADR 0020).
  const [turnOrder, setTurnOrder] = useState<readonly PlayerId[]>();
  // Nouvelle configuration : nouvelle partie, rien n'est repris.
  const gameKey = [playerCount, seed].join("-");

  // Nouvelle graine et nouvel ordre de passage : rien n'est repris.
  const newGame = () => {
    setSeed(randomSeed());
    setTurnOrder(undefined);
  };

  const toolbar = (controls?: LocalControls) => (
    <div
      className="local-play__toolbar"
      role="toolbar"
      aria-label={intl.formatMessage({ id: "local.toolbar" })}
    >
      {/* Le mode local n'est pas un mode de jeu : il sert au
                développement et aux tests (roadmap.md, issue #38). */}
      <p className="local-play__badge">
        <FormattedMessage id="local.testMode" />
      </p>
      {controls?.canChoosePlayer === true ? (
        <>
          {/* Au J3, chacun clique « Prêt » sur son appareil : ici, on
              choisit pour quel joueur on clique (issue #40). */}
          <label htmlFor={shownId}>
            <FormattedMessage id="local.shownPlayer" />
          </label>
          <select
            id={shownId}
            value={controls.shownPlayer}
            onChange={(event) => {
              controls.showPlayer(event.target.value);
            }}
          >
            {controls.players.map((player) => (
              <option key={player} value={player}>
                {player}
              </option>
            ))}
          </select>
        </>
      ) : null}
      {controls?.awaitingReady === true ? (
        <button type="button" onClick={controls.everyoneReady}>
          <FormattedMessage id="local.everyoneReady" />
        </button>
      ) : null}
    </div>
  );

  return (
    <div className="local-play">
      <GameMenu>
        <section
          className="game-menu__section"
          aria-labelledby={localSectionId}
        >
          <h3 id={localSectionId} className="game-menu__section-title">
            <FormattedMessage id="local.section" />
          </h3>
          <div className="game-menu__row">
            <label htmlFor={playersId}>
              <FormattedMessage id="local.players" />
            </label>
            <select
              id={playersId}
              value={playerCount}
              onChange={(event) => {
                const count = Number(event.target.value);
                if (isPlayerCount(count)) {
                  setPlayerCount(count);
                  setTurnOrder(undefined);
                }
              }}
            >
              {PLAYER_COUNTS.map((count) => (
                <option key={count} value={count}>
                  {intl.formatNumber(count)}
                </option>
              ))}
            </select>
            <button type="button" onClick={newGame}>
              <FormattedMessage id="local.newGame" />
            </button>
          </div>
        </section>
        <SettingsPanel />
      </GameMenu>
      {turnOrder === undefined ? (
        <>
          {toolbar()}
          <TurnOrderPicker
            key={gameKey}
            players={localPlayers(playerCount)}
            random={random}
            onConfirm={setTurnOrder}
          />
        </>
      ) : (
        <LocalGame
          key={gameKey}
          setup={createLocalSetup(playerCount, seed, turnOrder)}
          toolbar={toolbar}
          onNewGame={newGame}
        >
          <GameScreen />
        </LocalGame>
      )}
    </div>
  );
}
