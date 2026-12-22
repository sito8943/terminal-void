import type { GameState } from "@terminal-void/engine";

/** `backedUp`: the unreadable text is safe under the backup key, so saving again can't destroy it. */
export type LoadResult =
  | { status: "ok"; state: GameState }
  | { status: "empty" }
  | { status: "corrupt"; backedUp: boolean };
