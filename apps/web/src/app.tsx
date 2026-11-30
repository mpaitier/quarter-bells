import { FormattedMessage } from "react-intl";
import { ClockWorkbench } from "./workbench/clock-workbench";

export function App() {
  return (
    <main>
      {/* Titre masqué à l'écran : la table de jeu prend toute la place. Il
          reste le premier repère des lecteurs d'écran. */}
      <h1 className="visually-hidden">
        <FormattedMessage id="app.title" />
      </h1>
      {/* Provisoire : laissera la place à l'écran de jeu. */}
      <ClockWorkbench />
    </main>
  );
}
