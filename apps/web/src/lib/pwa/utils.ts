import { UPDATED_KEY } from "./constants";

/** Remembers, across the reload, that the player just updated. */
export function markUpdated(): void {
  try {
    sessionStorage.setItem(UPDATED_KEY, "1");
  } catch {
    // Only the welcome line is lost.
  }
}

/** True once, right after an update. */
export function takeUpdated(): boolean {
  try {
    const updated = sessionStorage.getItem(UPDATED_KEY) !== null;
    sessionStorage.removeItem(UPDATED_KEY);
    return updated;
  } catch {
    return false;
  }
}
