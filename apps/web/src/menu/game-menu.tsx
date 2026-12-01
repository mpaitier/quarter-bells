import {
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { useIntl } from "react-intl";

import "./game-menu.css";

interface GameMenuProps {
  /** Les sections du menu : paramètres, partie locale… */
  readonly children: ReactNode;
}

/**
 * Le menu de l'écran de jeu : un bouton « burger » en haut à gauche, qui
 * déplie un panneau sur toute la hauteur de l'écran, avec son propre
 * défilement. Le panneau passe par-dessus la table sans la déplacer.
 *
 * Bouton qui déplie une zone (aria-expanded), et non fenêtre modale : la
 * table reste lisible derrière. Échap, la croix ou un clic à côté le
 * ferment, et le focus revient sur le bouton.
 */
export function GameMenu({ children }: GameMenuProps) {
  const intl = useIntl();
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const titleId = useId();
  const burgerRef = useRef<HTMLButtonElement>(null);

  const close = () => {
    setOpen(false);
    burgerRef.current?.focus();
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape") {
      event.stopPropagation();
      close();
    }
  };

  return (
    <>
      <button
        ref={burgerRef}
        type="button"
        className="game-menu__burger"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={intl.formatMessage({ id: "menu.open" })}
        onClick={() => {
          setOpen((current) => !current);
        }}
      >
        <span aria-hidden="true">
          {intl.formatMessage({ id: "menu.burger" })}
        </span>
      </button>

      {open ? (
        <>
          {/* Clic à côté du panneau : il se ferme. Le clavier passe par
              Échap ou la croix, d'où l'absence de rôle sur ce fond. */}
          <div className="game-menu__backdrop" onClick={close} />
          <section
            id={panelId}
            className="game-menu__panel"
            aria-labelledby={titleId}
            onKeyDown={onKeyDown}
          >
            <header className="game-menu__header">
              <h2 id={titleId} className="game-menu__title">
                {intl.formatMessage({ id: "menu.title" })}
              </h2>
              <button
                type="button"
                // Le focus entre dans le panneau à l'ouverture.
                autoFocus
                aria-label={intl.formatMessage({ id: "menu.close" })}
                onClick={close}
              >
                <span aria-hidden="true">
                  {intl.formatMessage({ id: "menu.closeSymbol" })}
                </span>
              </button>
            </header>
            {children}
          </section>
        </>
      ) : null}
    </>
  );
}
