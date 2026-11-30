import {
  MAX_SEED,
  PLAYER_COUNTS,
  isPlayerCount,
  type PlayerCount,
} from "@quarter-bells/rules";
import { useId, useState } from "react";
import { FormattedMessage, useIntl } from "react-intl";

import { GameScreen } from "../game/game-screen";
import { LocalGame } from "../gateway/local/local-game";
import { createLocalSetup } from "../gateway/local/local-setup";
import "./local-play.css";

interface LocalPlayProps {
  /** Graine de la première partie. Par défaut, tirée au hasard. */
  readonly initialSeed?: number;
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
export function LocalPlay({ initialSeed }: LocalPlayProps) {
  const intl = useIntl();
  const playersId = useId();
  const [playerCount, setPlayerCount] = useState<PlayerCount>(3);
  const [seed, setSeed] = useState(() => initialSeed ?? randomSeed());
  const setup = createLocalSetup(playerCount, seed);
  // Nouvelle configuration : nouvelle partie, rien n'est repris.
  const gameKey = [playerCount, seed].join("-");

  return (
    <div className="local-play">
      <LocalGame
        key={gameKey}
        setup={setup}
        toolbar={({ inDiscussion, everyoneReady }) => (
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
                }
              }}
            >
              {PLAYER_COUNTS.map((count) => (
                <option key={count} value={count}>
                  {intl.formatNumber(count)}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => {
                setSeed(randomSeed());
              }}
            >
              <FormattedMessage id="local.newGame" />
            </button>
            {inDiscussion ? (
              <button type="button" onClick={everyoneReady}>
                <FormattedMessage id="local.everyoneReady" />
              </button>
            ) : null}
          </div>
        )}
      >
        <GameScreen />
      </LocalGame>
    </div>
  );
}
