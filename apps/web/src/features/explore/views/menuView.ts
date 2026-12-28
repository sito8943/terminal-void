import { entryOf, type GameState } from "@terminal-void/engine";
import type { CampOption } from "@terminal-void/look";
import { resolveName, type Locale } from "@/lang";
import { areaOf, bossIn, bossNear, canCampIn, dataOf, npcsIn } from "@/shared/lib/engine";
import { LOOK } from "@/shared/lib/game";
import { SCREENS } from "@/shared/lib/screens";
import type { Option, ScreenView } from "@/shared/views/types";
import { featureText, heroLine } from "@/shared/views/utils";

/** Game menu = the room the hero stands in: where it is, what it looks like, its exits, who there is to talk to, what there is to try, then the usual options (less the ones the game keeps for the camp). */
export function menuView(t: Locale, game: GameState, campOnly: readonly CampOption[] = LOOK.campOnly ?? [], npcs: readonly string[] = npcsIn(game.room)): ScreenView {
  const { room, character: c } = game;
  const { scenario, exits } = dataOf("rooms", room);
  const name = resolveName(t, { ref: "room", id: room });
  const description = entryOf(t.content.rooms, room)?.description ?? "";
  const areaName = (id: string) => resolveName(t, { ref: "area", id });
  const walk = exits.map(
    (to): Option => ({
      label: t.ui.lines.walkTo(resolveName(t, { ref: "room", id: to })),
      ...(areaOf(to) !== areaOf(room) && { detail: t.ui.lines.areaLevels(areaName(areaOf(to)), ...dataOf("areas", areaOf(to)).levels) }),
      icon: c && bossIn(to, c) ? "boss" : areaOf(to) !== areaOf(room) ? "leave" : "walk",
      effect: { kind: "action", action: { type: "move", to } },
    }),
  );
  const talk = npcs.map(
    (id): Option => ({ label: t.ui.lines.talkTo(resolveName(t, { ref: "npc", id })), icon: "heroes", effect: { kind: "action", action: { type: "talk", npc: id } } }),
  );
  const feature = featureText(t, game);
  const options: Option[] = [
    ...walk,
    ...talk,
    ...(feature?.options ?? []),
    ...(canCampIn(room) ? [{ label: t.ui.options.makeCamp, icon: "camp" as const, effect: { kind: "action" as const, action: { type: "makeCamp" as const } } }] : []),
    { label: t.ui.options.map, icon: "map", effect: { kind: "go", screen: SCREENS.map } },
    { label: t.ui.options.character, icon: "character", effect: { kind: "go", screen: SCREENS.character } },
    { label: t.ui.options.inventory, icon: "inventory", effect: { kind: "go", screen: SCREENS.inventory } },
    { label: t.ui.options.shop, icon: "shop", effect: { kind: "go", screen: SCREENS.shop } },
    { label: t.ui.options.log, icon: "log", effect: { kind: "go", screen: SCREENS.log } },
    { label: t.ui.options.help, icon: "help", effect: { kind: "help", from: SCREENS.menu } },
    { label: t.ui.options.save, icon: "save", effect: { kind: "save" } },
    { label: t.ui.options.mainMenu, icon: "mainMenu", effect: { kind: "go", screen: SCREENS.title } },
  ];
  return {
    title: name,
    tone: "info",
    lines: [t.ui.sheet.location(areaName(dataOf("scenarios", scenario).area), resolveName(t, { ref: "scenario", id: scenario })), description, ...(c ? [heroLine(t, c)] : []), ...(feature ? [feature.line] : []), ...(c && bossNear(room, c) ? [t.ui.lines.bossNear] : [])],
    options: options.filter(({ icon }) => !campOnly.some((id) => id === icon)),
  };
}
