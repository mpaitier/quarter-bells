import { useIntl } from "react-intl";

import { STEPS, type Step } from "./steps";

interface PhaseStepsProps {
  readonly current: Step;
}

/**
 * La phase en cours, toujours à l'écran (F-JEU-02) : les étapes de
 * l'épreuve, la courante soulignée et marquée pour les lecteurs d'écran.
 */
export function PhaseSteps({ current }: PhaseStepsProps) {
  const intl = useIntl();
  const currentIndex = STEPS.indexOf(current);
  return (
    <ol
      className="phase-steps"
      aria-label={intl.formatMessage({ id: "steps.label" })}
    >
      {STEPS.map((step, index) => {
        const className = [
          "phase-steps__step",
          index < currentIndex ? "phase-steps__step--done" : "",
          index === currentIndex ? "phase-steps__step--current" : "",
        ]
          .filter(Boolean)
          .join(" ");
        return (
          <li
            key={step}
            className={className}
            {...(index === currentIndex
              ? { "aria-current": "step" as const }
              : {})}
          >
            {intl.formatMessage({ id: `steps.${step}` as const })}
          </li>
        );
      })}
    </ol>
  );
}
