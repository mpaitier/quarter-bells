import { useEffect, useRef } from "react";
import { useIntl } from "react-intl";

import { CandleIcon } from "./candle-icon";
import { candleSlots, type CandleCounts } from "./candle-slots";
import { prefersReducedMotion } from "./prefers-reduced-motion";
import "./candles.css";

interface CandleTrackProps extends CandleCounts {
  /**
   * Une bougie bonus vient d'être gagnée (échec, F-JEU-14) : c'est la
   * dernière bougie bonus de la frise, elle arrive en grand depuis le centre
   * de l'écran.
   */
  readonly gainedBonus?: boolean;
}

/**
 * Les bougies du groupe, en frise, avec une phrase qui dit la même chose
 * pour qui ne voit pas les dessins. Sans bougie de base ni emplacement de
 * bonus, il n'y a rien à montrer.
 */
export function CandleTrack({
  gainedBonus = false,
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

  return (
    <figure className="candle-track">
      <ul className="candle-track__slots" aria-hidden="true">
        {slots.map((slot, index) => (
          // La frise ne change que par la fin : l'index est une clé stable.
          <CandleItem
            key={index}
            arriving={index === gainedIndex}
            slot={slot}
          />
        ))}
      </ul>
      <figcaption className="candle-track__caption">{caption}</figcaption>
    </figure>
  );
}

interface CandleItemProps {
  readonly slot: Parameters<typeof CandleIcon>[0]["slot"];
  readonly arriving: boolean;
}

/** Durée de l'arrivée d'une bougie bonus, en millisecondes. */
const ARRIVAL_DURATION = 1800;

function CandleItem({ slot, arriving }: CandleItemProps) {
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
  return (
    <li ref={ref} className={className}>
      <CandleIcon slot={slot} />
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
