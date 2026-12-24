export interface AppUpdate {
  ready: boolean;
  postpone: () => void;
  /** Switches to the new version and reloads the page. */
  apply: () => void;
}
