// Dessin provisoire d'une bougie, en attendant les dessins à la main
// (issue #56) qui prendront la même place dans le même viewBox.

import type { CandleSlot } from "./candle-slots";

/** Repère du dessin : une bougie deux fois plus haute que large. */
const VIEWBOX = "0 0 10 20";

const FLAME = "M5 1 C7.2 3.6 7.2 5.6 5 7 C2.8 5.6 2.8 3.6 5 1 Z";
const BODY = { x: 2.5, y: 8.5, width: 5, height: 10.5, rx: 1 } as const;

interface CandleIconProps {
  readonly slot: CandleSlot;
}

/**
 * Une bougie : allumée, éteinte et barrée une fois dépensée, ou réduite à
 * son contour en pointillé pour un emplacement de bonus vide. La flamme et
 * le trait distinguent les états sans la couleur (NF-ACC-01).
 */
export function CandleIcon({ slot }: CandleIconProps) {
  const className = [
    "candle-icon",
    `candle-icon--${slot.kind}`,
    `candle-icon--${slot.state}`,
  ].join(" ");
  return (
    <svg className={className} viewBox={VIEWBOX} aria-hidden="true">
      {slot.state === "empty" ? (
        <g className="candle-icon__outline">
          <path d={FLAME} />
          <rect {...BODY} />
        </g>
      ) : (
        <>
          {slot.state === "lit" ? (
            <path className="candle-icon__flame" d={FLAME} />
          ) : (
            <path
              className="candle-icon__smoke"
              d="M5 7.5 q-1.2 -1.6 0 -3.2 q1.2 -1.6 0 -3.2"
            />
          )}
          <line className="candle-icon__wick" x1={5} y1={7} x2={5} y2={8.5} />
          <rect className="candle-icon__body" {...BODY} />
          {slot.state === "spent" ? (
            <g className="candle-icon__strike">
              <line x1={1} y1={19} x2={9} y2={3} />
              <line x1={1} y1={19} x2={9} y2={3} />
            </g>
          ) : null}
        </>
      )}
    </svg>
  );
}
