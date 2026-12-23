/** Players have saved games under these names: they must not change. */
export const storageKeys = (id: string) => ({
  /** Prefix of the sound provider's own keys. */
  sound: id,
  save: `${id}:save`,
  /** Where an unreadable save is copied, so the next save doesn't destroy it. */
  corruptSave: `${id}:save:corrupt`,
  settings: `${id}:settings`,
  /** Left before reloading into a new version. */
  updated: `${id}:updated`,
});
