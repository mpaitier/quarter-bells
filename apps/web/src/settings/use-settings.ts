import { useContext, useSyncExternalStore } from "react";

import { SettingsContext } from "./settings-context";
import type { Settings } from "./settings-store";

/** Les réglages du joueur, et de quoi les changer. */
export function useSettings(): readonly [
  Settings,
  (changes: Partial<Settings>) => void,
] {
  const store = useContext(SettingsContext);
  const settings = useSyncExternalStore(store.subscribe, store.getSettings);
  return [settings, store.update];
}
