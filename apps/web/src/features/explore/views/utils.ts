import type { Direction, GameState } from "@terminal-void/engine";
import { resolveName, type Locale } from "@/lang";
import { areaOf, bossIn, dataOf, directionOf } from "@/shared/lib/engine";
import type { Option } from "@/shared/views/types";
import { DIRECTION_WORDS } from "./constants";

/**
 * The way out to each exit of the hero's room: its option, the room's name and whether the way has a direction
 * (those are on the menu itself; the rest, on the "Where to?" screen).
 */
export function waysOut(t: Locale, game: GameState, directionTo: (to: string) => Direction | undefined = (to) => directionOf(game.room, to)): { option: Option; place: string; directed: boolean }[] {
  const { room, character: c } = game;
  return dataOf("rooms", room).exits.map((to) => {
    const direction = directionTo(to);
    const place = resolveName(t, { ref: "room", id: to });
    const mark = c && bossIn(to, c) ? ("boss" as const) : areaOf(to) !== areaOf(room) ? ("leave" as const) : undefined;
    const option: Option = {
      label: direction ? `${t.ui.options[DIRECTION_WORDS[direction]]} · ${place}` : t.ui.lines.walkTo(place),
      ...(areaOf(to) !== areaOf(room) && { detail: t.ui.lines.areaLevels(resolveName(t, { ref: "area", id: areaOf(to) }), ...dataOf("areas", areaOf(to)).levels) }),
      // With a direction, the icon says the way, and what else it is goes apart.
      icon: direction ? DIRECTION_WORDS[direction] : (mark ?? "walk"),
      ...(direction && mark && { mark }),
      effect: { kind: "action", action: { type: "move", to } },
    };
    return { option, place, directed: direction !== undefined };
  });
}
