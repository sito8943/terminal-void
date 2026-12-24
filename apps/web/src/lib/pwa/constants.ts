import { STORAGE_KEYS } from "@/lib/game";

/** Sent to a downloaded version so it takes over now. pwa/sw.js waits for this same text. */
export const ACTIVATE_MESSAGE = "activate";

/** Left before the reload, so the new version can say it is new. */
export const UPDATED_KEY = STORAGE_KEYS.updated;

/** How often a game left open looks for a new version. It also looks every time the player comes back to it. */
export const CHECK_INTERVAL_MS = 10 * 60 * 1000;

/** If the new version doesn't answer, reload anyway: the page works with either. */
export const ACTIVATE_TIMEOUT_MS = 5000;
