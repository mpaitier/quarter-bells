import { use, useEffect, useEffectEvent, useRef, type ReactNode } from "react";

import { DealContext } from "./deal-context";

/** Durée du trajet d'une carte, du paquet à la main, en millisecondes. */
export const DEAL_FLIGHT = 450;

interface DealtItemProps {
  /**
   * La carte est déjà distribuée. Avant, sa place est gardée mais vide : la
   * main ne change pas de taille pendant la distribution.
   */
  readonly dealt: boolean;
  readonly children: ReactNode;
}

/**
 * Une carte d'une main ou d'une réserve. Quand elle est distribuée, elle
 * vole depuis le paquet jusqu'à sa place (seule la transformation est
 * animée, la mise en page ne bouge pas).
 */
export function DealtItem({ dealt, children }: DealtItemProps) {
  const deal = use(DealContext);
  const ref = useRef<HTMLLIElement>(null);

  // Lit le paquet au moment où la carte devient distribuée, sans relancer
  // l'animation quand le contexte change.
  const flyFromDeck = useEffectEvent((): Animation | undefined => {
    const item = ref.current;
    const from = deal?.origin();
    if (item === null || from === undefined) {
      return undefined;
    }
    if (typeof item.animate !== "function") {
      return undefined;
    }
    const to = item.getBoundingClientRect();
    const dx = from.left + from.width / 2 - (to.left + to.width / 2);
    const dy = from.top + from.height / 2 - (to.top + to.height / 2);
    const scale = to.width > 0 ? from.width / to.width : 1;
    const start = `translate(${String(dx)}px, ${String(dy)}px) scale(${String(scale)})`;
    return item.animate([{ transform: start }, { transform: "none" }], {
      duration: DEAL_FLIGHT,
      easing: "ease-out",
    });
  });

  useEffect(() => {
    if (!dealt) {
      return;
    }
    const animation = flyFromDeck();
    return () => {
      animation?.cancel();
    };
  }, [dealt]);

  return (
    <li ref={ref} className={dealt ? undefined : "hand__slot--undealt"}>
      {children}
    </li>
  );
}
