import { UPDATED_KEY } from "./constants";

/** Remembers, across the reload, that the player just updated. */
export function markUpdated(): void {
  try {
    sessionStorage.setItem(UPDATED_KEY, "1");
  } catch (error) {
    // Only the welcome line is lost.
    console.warn("Could not remember the update", error);
  }
}

/** True once, right after an update. */
export function takeUpdated(): boolean {
  try {
    const updated = sessionStorage.getItem(UPDATED_KEY) !== null;
    sessionStorage.removeItem(UPDATED_KEY);
    return updated;
  } catch (error) {
    console.warn("Could not read whether the game was just updated", error);
    return false;
  }
}

/** Asks the browser for a new version, when the page is in sight and online. */
export function checkForUpdate(): void {
  if (document.visibilityState !== "visible" || !navigator.onLine) return;
  navigator.serviceWorker
    .getRegistration()
    .then((r) => r?.update())
    .catch((error: unknown) => console.warn("Could not look for a new version", error));
}
