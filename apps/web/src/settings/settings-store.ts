// Réglages du joueur, gardés dans le navigateur (localStorage) en attendant
// les profils du J3.
//
// Le stockage peut manquer ou échouer : navigation privée, quota dépassé,
// stockage désactivé, ou valeur abîmée par une ancienne version. Dans tous
// ces cas, les réglages par défaut s'appliquent et le jeu continue : un
// réglage perdu ne doit jamais empêcher de jouer.

/** Tous les réglages du joueur. */
export interface Settings {
  /**
   * Guidage des poses (F-JEU-08, F-JEU-20) : sections interdites signalées
   * pendant la sélection, règle mise en avant et cartes valides après un
   * refus.
   */
  readonly guidance: boolean;
}

export const DEFAULT_SETTINGS: Settings = { guidance: true };

/** Clé dans le stockage. Le suffixe permet de changer de format plus tard. */
export const SETTINGS_STORAGE_KEY = "quarter-bells.settings.v1";

/** La partie de l'API Storage dont le magasin a besoin. */
export type SettingsStorage = Pick<Storage, "getItem" | "setItem">;

export interface SettingsStore {
  /** Les réglages actuels. Même objet tant qu'ils n'ont pas changé. */
  readonly getSettings: () => Settings;
  /** Change certains réglages, et les enregistre si le stockage le permet. */
  readonly update: (changes: Partial<Settings>) => void;
  /** Prévient à chaque changement. Renvoie de quoi se désabonner. */
  readonly subscribe: (listener: () => void) => () => void;
}

/**
 * Crée un magasin de réglages sur un stockage donné : localStorage dans
 * l'application, un stockage en mémoire ou défaillant dans les tests.
 */
export function createSettingsStore(
  storage: SettingsStorage | undefined,
): SettingsStore {
  let settings = read(storage);
  const listeners = new Set<() => void>();

  return {
    getSettings: () => settings,
    update: (changes) => {
      settings = { ...settings, ...changes };
      write(storage, settings);
      for (const listener of [...listeners]) {
        listener();
      }
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

/**
 * Le localStorage du navigateur, ou undefined s'il n'est pas accessible :
 * certains navigateurs lèvent une erreur dès qu'on lit la propriété.
 */
export function browserStorage(): SettingsStorage | undefined {
  try {
    return globalThis.localStorage;
  } catch {
    return undefined;
  }
}

function read(storage: SettingsStorage | undefined): Settings {
  try {
    const raw = storage?.getItem(SETTINGS_STORAGE_KEY);
    if (raw === null || raw === undefined) {
      return DEFAULT_SETTINGS;
    }
    const parsed: unknown = JSON.parse(raw);
    // On ne garde que les réglages connus, avec le bon type : une valeur
    // inattendue retombe sur la valeur par défaut, réglage par réglage.
    const guidance =
      typeof parsed === "object" && parsed !== null && "guidance" in parsed
        ? parsed.guidance
        : undefined;
    return {
      guidance:
        typeof guidance === "boolean" ? guidance : DEFAULT_SETTINGS.guidance,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function write(storage: SettingsStorage | undefined, settings: Settings): void {
  try {
    storage?.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Quota dépassé ou stockage refusé : le réglage vaut pour cette visite.
  }
}
