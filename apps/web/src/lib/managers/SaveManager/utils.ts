/** localStorage, or null when blocked (private mode, disabled site data). */
export function safeLocalStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** The first hero is under the key there was when only one could be kept. */
export const slotKey = (key: string, slot: number): string => (slot === 1 ? key : `${key}:${slot}`);

/** Where an unreadable save is copied, so the next save doesn't destroy it. */
export const corruptKey = (key: string, slot: number): string => `${slotKey(key, slot)}:corrupt`;
