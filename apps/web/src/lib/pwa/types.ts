export interface AppUpdates {
  /** Turns on offline play and starts looking for new versions. */
  start: (script: string) => Promise<void>;
  subscribe: (onChange: () => void) => () => void;
  /** The new version downloaded and waiting, or null. */
  waiting: () => ServiceWorker | null;
  /** Switches to it and reloads the page. */
  apply: () => void;
}
