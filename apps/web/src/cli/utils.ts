import type { Locale } from "@/lang";
import { guessVisited } from "@/shared/lib/engine";
import { LOOK } from "@/shared/lib/game";
import { drawWay } from "@/features/explore";
import { foeLine, type ScreenView } from "@/shared/views";
import { EXIT_COMMANDS, UNMARKED_GAME } from "./constants";
import type { PlayState } from "./types";

export const isExit = (command: string): boolean => EXIT_COMMANDS.includes(command.trim().toLowerCase());

/** The screen as plain text, with its options numbered like in the web, plus the way out. */
export function screenText(t: Locale, { title, lines, question, options, foes = [], map = [] }: ScreenView): string {
  // A terminal has room for the tip too: it follows the detail.
  const list = options.map((o, i) => {
    const more = [o.detail, o.tip].filter(Boolean).join(". ");
    return `  ${i + 1}. ${o.label}${more ? `  — ${more}` : ""}`;
  });
  return [`\n[ ${title} ]`, ...foes.filter((f) => f.enemy.hp > 0).map(foeLine), ...lines, ...map.flatMap(drawWay), ...(question ? [question] : []), ...list, `  0. ${t.ui.terminal.exit}`].join("\n");
}

/** Reads a kept game; null if it isn't one. */
export function parsePlay(text: string): PlayState | null {
  try {
    const state = JSON.parse(text) as Partial<PlayState> | null;
    const ok = typeof state?.seed === "number" && typeof state.draws === "number" && !!state.lang && !!state.session?.game?.phase;
    if (!ok) return null;
    const { session, ...rest } = state as PlayState;
    // Games kept before the map don't say which rooms were visited; before the heroes, there was only one.
    const game = { ...session.game, visited: session.game.visited ?? guessVisited(session.game) };
    return { ...rest, session: { ...session, slot: session.slot ?? 1, others: session.others ?? {}, game } };
  } catch {
    // Null is the contract: `pnpm play` (tooling/play.ts) throws "not a kept game" and says what to do.
    return null;
  }
}

/** The id of the game a kept game belongs to, if it isn't `current`; else null. */
export function otherGame({ game = UNMARKED_GAME }: PlayState, current: string = LOOK.id): string | null {
  return game === current ? null : game;
}
