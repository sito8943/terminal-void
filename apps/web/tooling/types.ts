import type { Problem } from "@terminal-void/checker";
import type { GameData } from "@terminal-void/engine";
import type { GameLook } from "@terminal-void/look";

export interface ServerOptions {
  port?: number;
  host?: string | boolean;
  open?: boolean;
  /** A `port` that was asked for is that one or nothing, unless this says otherwise. */
  strictPort?: boolean;
}

/** A value loaded through Vite, or why it couldn't be. */
export interface Loaded<T> {
  value?: T;
  problem?: Problem;
}

export interface Inspection {
  data: GameData | undefined;
  look: GameLook | undefined;
  problems: Problem[];
}

/** The packages as the tools load them through Vite. */
export type Checker = typeof import("@terminal-void/checker");
export type Loader = typeof import("@terminal-void/loader");
