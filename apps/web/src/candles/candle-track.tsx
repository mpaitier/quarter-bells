import { useEffect, useRef } from "react";
import { useIntl } from "react-intl";

import { CandleIcon } from "./candle-icon";
import { candleSlots, type CandleCounts } from "./candle-slots";
import { prefersReducedMotion } from "../motion/prefers-reduced-motion";
import "./candles.css";

interface CandleTrackProps extends CandleCounts {
  /**
   * Une bougie bonus vient d'être gagnée (échec, F-JEU-14) : c'est la
   * dernière bougie bonus de la frise, elle arrive en grand depuis le centre
   * de l'écran.
   */
  readonly gainedBonus?: boolean;
  /**
   * Choix de poser face visible, pendant la Pose et au tour du joueur : la
   * prochaine bougie à dépenser devient un bouton. Absent : rien à cliquer.
   */
  readonly faceUp?: FaceUpChoice;
}

export interface FaceUpChoice {
  readonly active: boolean;
  readonly onToggle: () => void;
}

/**
 * Les bougies du groupe, en frise. Une phrase dit la même chose aux
 * lecteurs d'écran : c'est le nom du groupe. Sans bougie de base ni
 * emplacement de bonus, il n'y a rien à montrer.
 */
export function CandleTrack({
  gainedBonus = false,
  faceUp,
  ...counts
}: CandleTrackProps) {
  const intl = useIntl();
  const slots = candleSlots(counts);
  if (slots.length === 0) {
    return null;
  }

  const { base, bonus, spent = 0, maxBonus } = counts;
  const caption =
    base === undefined
      ? intl.formatMessage(
          { id: gainedBonus ? "candles.bonusGained" : "candles.bonus" },
          { bonus, max: maxBonus },
        )
      : intl.formatMessage(
          { id: "candles.available" },
          { left: base + bonus - spent, total: base + bonus, bonus },
        );
  // Rang de la bougie gagnée : la dernière bougie bonus possédée.
  const gainedIndex = gainedBonus ? (base ?? 0) + bonus - 1 : -1;

  // Les bougies se dépensent de gauche à droite : la prochaine est la
  // première encore allumée.
  const nextIndex = slots.findIndex((slot) => slot.state === "lit");

  return (
    <div className="candle-track" role="group" aria-label={caption}>
      <ul className="candle-track__slots">
        {slots.map((slot, index) => (
          // La frise ne change que par la fin : l'index est une clé stable.
          <CandleItem
            key={index}
            arriving={index === gainedIndex}
            slot={slot}
            {...(index === nextIndex && faceUp !== undefined ? { faceUp } : {})}
          />
        ))}
      </ul>
    </div>
  );
}

interface CandleItemProps {
  readonly slot: Parameters<typeof CandleIcon>[0]["slot"];
  readonly arriving: boolean;
  readonly faceUp?: FaceUpChoice;
}

/** Durée de l'arrivée d'une bougie bonus, en millisecondes. */
const ARRIVAL_DURATION = 1800;

function CandleItem({ slot, arriving, faceUp }: CandleItemProps) {
  const intl = useIntl();
  const ref = useRef<HTMLLIElement>(null);

  useEffect(() => {
    const item = ref.current;
    if (!arriving || item === null || prefersReducedMotion()) {
      return;
    }
    const animation = item.animate(arrivalFrames(item), {
      duration: ARRIVAL_DURATION,
      easing: "ease-in-out",
    });
    return () => {
      animation.cancel();
    };
  }, [arriving]);

  const className = [
    "candle-track__slot",
    slot.kind === "bonus" ? "candle-track__slot--bonus" : "",
    arriving ? "candle-track__slot--arriving" : "",
  ]
    .filter(Boolean)
    .join(" ");
  if (faceUp === undefined) {
    // Dessin seul : le nom du groupe dit déjà ce que montre la frise.
    return (
      <li ref={ref} className={className} aria-hidden="true">
        <CandleIcon slot={slot} />
      </li>
    );
  }
  // La bougie à dépenser : un halo qui clignote invite à cliquer dessus,
  // un halo fixe dit qu'elle sera dépensée à la prochaine pose.
  return (
    <li ref={ref} className={className}>
      <button
        type="button"
        className="candle-track__toggle"
        aria-pressed={faceUp.active}
        aria-label={intl.formatMessage({ id: "game.faceUp" })}
        onClick={faceUp.onToggle}
      >
        <CandleIcon slot={slot} />
      </button>
    </li>
  );
}

/** Agrandissement de la bougie quand elle est au centre de l'écran. */
const ARRIVAL_SCALE = 5;

/**
 * La bougie apparaît en grand au centre de l'écran, y reste un instant, puis
 * rejoint sa place en rétrécissant. Calculé depuis sa place finale : seule
 * la transformation change, la mise en page ne bouge pas.
 */
function arrivalFrames(item: HTMLElement): Keyframe[] {
  const box = item.getBoundingClientRect();
  const dx = window.innerWidth / 2 - (box.left + box.width / 2);
  const dy = window.innerHeight / 2 - (box.top + box.height / 2);
  const center = `translate(${String(dx)}px, ${String(dy)}px)`;
  return [
    { offset: 0, opacity: 0, transform: `${center} scale(0)` },
    {
      offset: 0.2,
      opacity: 1,
      transform: `${center} scale(${String(ARRIVAL_SCALE)})`,
    },
    { offset: 0.5, transform: `${center} scale(${String(ARRIVAL_SCALE)})` },
    { offset: 1, transform: "translate(0, 0) scale(1)" },
  ];
}
