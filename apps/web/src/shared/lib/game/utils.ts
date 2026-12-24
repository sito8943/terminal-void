/** Players have saved games under these names: they must not change. */
export const storageKeys = (id: string) => ({
  /** Prefix of the sound provider's own keys. */
  sound: id,
  /** The first hero. The others and the unreadable ones add to it (SaveManager). */
  save: `${id}:save`,
  /** Slot of the hero played last. */
  currentHero: `${id}:hero`,
  settings: `${id}:settings`,
  /** Left before reloading into a new version. */
  updated: `${id}:updated`,
});
