import { createContext } from "react";

import { browserStorage, createSettingsStore } from "./settings-store";

/**
 * Le magasin de réglages de l'application, sur le localStorage. Un test peut
 * en fournir un autre avec SettingsContext, sur un stockage en mémoire.
 */
export const SettingsContext = createContext(
  createSettingsStore(browserStorage()),
);
