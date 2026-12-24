import { CHECK_INTERVAL_MS } from "./constants";
import { createAppUpdates } from "./createAppUpdates";
import type { AppUpdates } from "./types";
import { takeUpdated } from "./utils";

/** Null in development (it would serve old code) and where the browser can't do it. */
export const appUpdates: AppUpdates | null =
  import.meta.env.PROD && "serviceWorker" in navigator ? createAppUpdates(navigator.serviceWorker, () => location.reload()) : null;

/** Read once per page load: React may run initial states twice. */
export const justUpdated: boolean = takeUpdated();

/** Keeps the game on the device to play without internet, and looks for new versions while it is open. */
export function startAppUpdates(): void {
  // Without it (private window, no space left) the game still works online; the console says why.
  appUpdates?.start(`${import.meta.env.BASE_URL}sw.js`).catch((error: unknown) => console.warn("Offline play is off", error));
  if (!appUpdates) return;
  const check = () => {
    if (document.visibilityState !== "visible" || !navigator.onLine) return;
    navigator.serviceWorker
      .getRegistration()
      .then((r) => r?.update())
      .catch((error: unknown) => console.warn("Could not look for a new version", error));
  };
  document.addEventListener("visibilitychange", check);
  window.addEventListener("online", check);
  setInterval(check, CHECK_INTERVAL_MS);
}
