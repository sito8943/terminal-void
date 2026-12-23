import { areaOf, AREAS, bossNear, ROOMS, SCENARIOS, type GameState } from "@terminal-void/engine";
import type { Locale } from "../lang";
import { SCREENS } from "../lib/screens";
import type { Option, ScreenView } from "./types";
import { featureText, heroLine } from "./utils";

/** Game menu = the room the hero stands in: where it is, what it looks like, its exits, what there is to try, then the usual options. */
export function menuView(t: Locale, game: GameState): ScreenView {
  const { room, character: c } = game;
  const { scenario, exits } = ROOMS[room];
  const here = t.content.rooms[room];
  const walk = exits.map(
    (to): Option => ({
      label: t.ui.lines.walkTo(t.content.rooms[to].name),
      ...(areaOf(to) !== areaOf(room) && { detail: t.ui.lines.areaLevels(t.content.areas[areaOf(to)], ...AREAS[areaOf(to)].levels) }),
      effect: { kind: "action", action: { type: "move", to } },
    }),
  );
  const feature = featureText(t, game);
  return {
    title: here.name,
    tone: "info",
    lines: [t.ui.sheet.location(t.content.areas[SCENARIOS[scenario].area], t.content.scenarios[scenario]), here.description, ...(c ? [heroLine(t, c)] : []), ...(feature ? [feature.line] : []), ...(c && bossNear(room, c) ? [t.ui.lines.bossNear] : [])],
    options: [
      ...walk,
      ...(feature ? [feature.option] : []),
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
