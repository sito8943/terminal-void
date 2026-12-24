import type { GameState } from "@terminal-void/engine";

export interface LoadResult {
  /** The hero played last, or the first one there is. Its slot is empty if there are none. */
  slot: number;
  /** The heroes that could be read, by slot. */
  heroes: Record<number, GameState>;
  /** The ones that couldn't. `backedUp`: the text is safe under the backup key, so saving again can't destroy it. */
  corrupt: { slot: number; backedUp: boolean }[];
}
