import type { LangCode } from "../lang";
import type { Session } from "../lib/session";

/** A terminal game between two commands. Same seed + same commands → same game. */
export interface PlayState {
  seed: number;
  /** Random numbers used so far: the next command goes on from there. */
  draws: number;
  lang: LangCode;
  session: Session;
}

export interface PlayResult {
  state: PlayState;
  output: string;
  /** The player asked to leave. */
  exit: boolean;
}
