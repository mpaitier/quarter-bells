import {
  GAME_CLOCKS,
  PLAYER_COUNTS,
  SECTION_COUNT,
  isPlayerCount,
  type CardId,
  type PlayerCount,
} from "@quarter-bells/rules";
import { useId, useState } from "react";
import { FormattedMessage, useIntl } from "react-intl";

import { OtherHand } from "../cards/other-hand";
import { OwnHand } from "../cards/own-hand";
import { ClockFace } from "../clock/clock-face";
import { sectionHour } from "../clock/clock-geometry";
import { SAMPLE_PLACEMENTS } from "./sample-placements";
import { sampleTable } from "./sample-seats";
import "./clock-workbench.css";

const SECTION_INDEXES = Array.from({ length: SECTION_COUNT }, (_, i) => i);

/**
 * Atelier provisoire (issues #35 et #36) : affiche une horloge du jeu au
 * choix et des mains d'exemple, pour vérifier à l'œil leur rendu. Il
 * disparaîtra quand l'écran de jeu affichera la partie.
 */
export function ClockWorkbench() {
  const intl = useIntl();
  const clockSelectId = useId();
  const startSelectId = useId();
  const playersSelectId = useId();
  const [clockIndex, setClockIndex] = useState(0);
  const [startSection, setStartSection] = useState<number | undefined>();
  const [showCards, setShowCards] = useState(false);
  const [selectedCardId, setSelectedCardId] = useState<CardId | undefined>();
  const [playerCount, setPlayerCount] = useState<PlayerCount>(3);
  const table = sampleTable(playerCount);

  // Le sélecteur ne propose que des index de GAME_CLOCKS, et la liste n'est
  // jamais vide : la première horloge n'est qu'une valeur de repli pour le
  // typage.
  const clock = GAME_CLOCKS[clockIndex] ?? GAME_CLOCKS[0];

  return (
    <section className="clock-workbench">
      <form className="clock-workbench__controls">
        <label htmlFor={clockSelectId}>
          <FormattedMessage id="workbench.clock" />
        </label>
        <select
          id={clockSelectId}
          value={clockIndex}
          onChange={(event) => {
            setClockIndex(Number(event.target.value));
            setStartSection(undefined);
          }}
        >
          {GAME_CLOCKS.map((candidate, index) => (
            <option key={candidate.uid} value={index}>
              {intl.formatMessage(
                { id: "workbench.clockOption" },
                {
                  chapter: candidate.chapter,
                  position: candidate.indexInChapter + 1,
                },
              )}
            </option>
          ))}
        </select>

        <label htmlFor={startSelectId}>
          <FormattedMessage id="workbench.startSection" />
        </label>
        <select
          id={startSelectId}
          value={startSection ?? clock.defaultStartSection}
          onChange={(event) => {
            setStartSection(Number(event.target.value));
          }}
        >
          {SECTION_INDEXES.map((index) => (
            <option key={index} value={index}>
              {intl.formatMessage(
                { id: "clock.section.label" },
                { hour: sectionHour(index) },
              )}
            </option>
          ))}
        </select>

        <label htmlFor={playersSelectId}>
          <FormattedMessage id="workbench.players" />
        </label>
        <select
          id={playersSelectId}
          value={playerCount}
          onChange={(event) => {
            const count = Number(event.target.value);
            // Le sélecteur ne propose que des nombres de joueurs valides.
            if (isPlayerCount(count)) {
              setPlayerCount(count);
              setSelectedCardId(undefined);
            }
          }}
        >
          {PLAYER_COUNTS.map((count) => (
            <option key={count} value={count}>
              {intl.formatNumber(count)}
            </option>
          ))}
        </select>

        <label>
          <input
            type="checkbox"
            checked={showCards}
            onChange={(event) => {
              setShowCards(event.target.checked);
            }}
          />
          <FormattedMessage id="workbench.sampleCards" />
        </label>
      </form>

      <div className="clock-workbench__others">
        {table.otherSeats.map((seat) => (
          <OtherHand key={seat.player} seat={seat} />
        ))}
      </div>

      <div className="clock-workbench__clock">
        <ClockFace
          clock={clock}
          startSection={startSection ?? clock.defaultStartSection}
          placements={showCards ? SAMPLE_PLACEMENTS : []}
        />
      </div>

      {/* Cliquer sur la carte sélectionnée la désélectionne. */}
      <OwnHand
        seat={table.ownSeat}
        selectedCardId={selectedCardId}
        onSelect={(cardId) => {
          setSelectedCardId((current) =>
            current === cardId ? undefined : cardId,
          );
        }}
      />
    </section>
  );
}
