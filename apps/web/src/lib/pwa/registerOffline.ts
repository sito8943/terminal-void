/** Keeps the game on the device to play without internet. Only in the build: in development it would serve old code. */
export function registerOffline(): void {
  if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
  // Without it (private window, no space left) the game still works online.
  navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => undefined);
}
