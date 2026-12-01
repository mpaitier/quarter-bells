import { useState } from "react";
import { useIntl } from "react-intl";

interface ConfirmButtonProps {
  /** Le bouton, avant confirmation. */
  readonly label: string;
  /** La question posée avant d'agir. */
  readonly question: string;
  readonly onConfirm: () => void;
}

/**
 * Bouton d'une décision qu'on ne peut pas défaire (arrêter la partie,
 * recommencer le chapitre) : un premier clic pose la question, le second
 * agit. « Annuler » revient au bouton.
 */
export function ConfirmButton({
  label,
  question,
  onConfirm,
}: ConfirmButtonProps) {
  const intl = useIntl();
  const [asking, setAsking] = useState(false);

  if (!asking) {
    return (
      <button
        type="button"
        onClick={() => {
          setAsking(true);
        }}
      >
        {label}
      </button>
    );
  }
  return (
    <span className="confirm-button" role="group" aria-label={question}>
      <span className="confirm-button__question">{question}</span>
      <button
        type="button"
        // La question vient d'apparaître : le focus va sur la réponse.
        autoFocus
        onClick={() => {
          setAsking(false);
          onConfirm();
        }}
      >
        {intl.formatMessage({ id: "confirm.yes" })}
      </button>
      <button
        type="button"
        onClick={() => {
          setAsking(false);
        }}
      >
        {intl.formatMessage({ id: "confirm.no" })}
      </button>
    </span>
  );
}
