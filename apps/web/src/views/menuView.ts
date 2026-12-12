import { ROOMS, SCENARIOS, type RoomKey } from "@terminal-void/engine";
import type { Locale } from "../lang";
import { SCREENS } from "../lib/screens";
import type { Option, ScreenView } from "./types";

/** Game menu = the room the hero stands in: where it is, what it looks like, its exits, then the usual options. */
export function menuView(t: Locale, room: RoomKey): ScreenView {
  const { scenario, exits } = ROOMS[room];
  const here = t.content.rooms[room];
  const walk = exits.map(
    (to): Option => ({
      label: t.ui.lines.walkTo(t.content.rooms[to].name),
      effect: { kind: "action", action: { type: "move", to } },
    }),
  );
  return {
    title: here.name,
    tone: "info",
    lines: [t.ui.sheet.location(t.content.areas[SCENARIOS[scenario].area], t.content.scenarios[scenario]), here.description],
    options: [
      ...walk,
      { label: t.ui.options.makeCamp, effect: { kind: "action", action: { type: "makeCamp" } } },
      { label: t.ui.options.character, effect: { kind: "go", screen: SCREENS.character } },
      { label: t.ui.options.inventory, effect: { kind: "go", screen: SCREENS.inventory } },
      { label: t.ui.options.shop, effect: { kind: "go", screen: SCREENS.shop } },
      { label: t.ui.options.log, effect: { kind: "go", screen: SCREENS.log } },
      { label: t.ui.options.save, effect: { kind: "save" } },
      { label: t.ui.options.mainMenu, effect: { kind: "go", screen: SCREENS.title } },
    ],
  };
}
