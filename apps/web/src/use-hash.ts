import { useSyncExternalStore } from "react";

function subscribe(onChange: () => void): () => void {
  window.addEventListener("hashchange", onChange);
  return () => {
    window.removeEventListener("hashchange", onChange);
  };
}

function getHash(): string {
  return window.location.hash;
}

/** L'ancre de l'adresse (« #atelier »), suivie à chaque changement. */
export function useHash(): string {
  return useSyncExternalStore(subscribe, getHash);
}
