import type { LangCode } from "@/lang";
import type { Session } from "@/shared/lib/session";

/** A terminal game between two commands. Same seed + same commands → same game. */
export interface PlayState {
  /** Id of the game it belongs to. Missing in games kept before there were others: those are of the first one. */
  game?: string;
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
