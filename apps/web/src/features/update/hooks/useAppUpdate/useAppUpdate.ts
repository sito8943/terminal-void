import { useState, useSyncExternalStore } from "react";
import { appUpdates, markUpdated } from "@/features/update/lib/pwa";
import type { AppUpdate } from "./types";
import { nothingWaiting, subscribeToNothing } from "./utils";

/** Whether a new version is ready to use, until the player leaves it for later. */
export function useAppUpdate(): AppUpdate {
  const waiting = useSyncExternalStore(appUpdates?.subscribe ?? subscribeToNothing, appUpdates?.waiting ?? nothingWaiting);
  const [postponed, setPostponed] = useState<ServiceWorker | null>(null);
  return {
    // An even newer version asks again.
    ready: waiting !== null && waiting !== postponed,
    postpone: () => setPostponed(waiting),
    apply: () => {
      markUpdated();
      appUpdates?.apply();
    },
  };
}
