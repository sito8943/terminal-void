import { createRng } from "@terminal-void/engine";
import { LOCALES, type LangCode } from "@/lang";
import { createGame } from "@/shared/lib/engine";
import { LOOK } from "@/shared/lib/game";
import { sessionView, submitText } from "@/features/session";
import { createSession, feedbackLine } from "@/shared/lib/session";
import { DEFAULT_SETTINGS } from "@/shared/lib/settings";
import { renderLine } from "@/shared/lib/utils";
import type { PlayResult, PlayState } from "./types";
import { isExit, screenText } from "./utils";

export const newPlay = (seed: number, lang: LangCode): PlayState => ({ game: LOOK.id, seed, draws: 0, lang, session: createSession(createGame()) });

/** Types each command in turn and returns what the player reads, ending with the current screen (unless they leave). */
export function play(state: PlayState, commands: readonly string[]): PlayResult {
  const t = LOCALES[state.lang];
  const { dice } = DEFAULT_SETTINGS;
  const source = createRng(state.seed);
  for (let i = 0; i < state.draws; i++) source();

  let { draws, session } = state;
  const rng = () => {
    draws++;
    return source();
  };
  const out: string[] = [];
  const screen = () => screenText(t, sessionView({ t, dice }, session));
  for (const [i, command] of commands.entries()) {
    if (isExit(command)) {
      out.push(t.ui.terminal.goodbye);
      return { state: { ...state, draws, session }, output: out.join("\n"), exit: true };
    }
    const turn = submitText({ t, dice, rng }, session, command);
    session = turn.session;
    // The game is kept after every command, so "Save" only has to say it worked.
    const entries = turn.save.includes(session.slot) && session.game.character ? [...turn.entries, feedbackLine("saved", {}, "good")] : turn.entries;
    out.push(...entries.map((e) => renderLine(t, e, dice).text).filter(Boolean));
    // Screens passed through are only worth printing when nothing else tells what happened (shop, character…).
    if (turn.entries.length <= 1 && i < commands.length - 1) out.push(screen());
  }
  out.push(screen());
  return { state: { ...state, draws, session }, output: out.join("\n"), exit: false };
}
