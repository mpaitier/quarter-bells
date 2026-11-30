import type { PlayerId } from "@quarter-bells/rules";
import { useEffect, useId, useRef } from "react";
import { useIntl } from "react-intl";

import "./handoff-screen.css";

interface HandoffScreenProps {
  /** Le joueur qui doit prendre l'appareil. */
  readonly player: PlayerId;
  /** Le joueur a l'appareil en main : sa main peut s'afficher. */
  readonly onReveal: () => void;
}

/**
 * Écran neutre entre deux tours du mode local (issue #38) : il cache toute
 * la table pendant que l'appareil change de mains, et c'est le joueur
 * suivant qui révèle sa main lui-même (F-JEU-03, F-JEU-10).
 *
 * Propre au mode local : au J3, chaque joueur a son appareil et cet écran
 * n'existe pas. Il vit donc dans l'adaptateur local, pas dans l'écran de
 * jeu.
 */
export function HandoffScreen({ player, onReveal }: HandoffScreenProps) {
  const intl = useIntl();
  const titleId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Le focus va au bouton : au clavier, Entrée suffit pour révéler, et un
  // lecteur d'écran annonce tout de suite à qui c'est le tour.
  useEffect(() => {
    buttonRef.current?.focus();
  }, [player]);

  return (
    <section className="handoff-screen" aria-labelledby={titleId}>
      <h2 id={titleId} className="handoff-screen__title">
        {intl.formatMessage({ id: "handoff.title" }, { player })}
      </h2>
      <p>{intl.formatMessage({ id: "handoff.instructions" }, { player })}</p>
      <button
        ref={buttonRef}
        type="button"
        className="handoff-screen__reveal"
        onClick={onReveal}
      >
        {intl.formatMessage({ id: "handoff.reveal" }, { player })}
      </button>
    </section>
  );
}
