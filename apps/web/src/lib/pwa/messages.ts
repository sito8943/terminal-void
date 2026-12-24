// Imports nothing: pwa/build.ts reads it in Node to fill in the service worker.

/** Sent to a downloaded version so it takes over now. pwa/sw.ts waits for this same text. */
export const ACTIVATE_MESSAGE = "activate";
