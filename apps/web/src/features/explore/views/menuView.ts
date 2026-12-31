import { entryOf, type Direction, type GameState } from "@terminal-void/engine";
import type { CampOption, HideableOption } from "@terminal-void/look";
import { questsOption } from "@/features/quests";
import { resolveName, type Locale } from "@/lang";
import { bossNear, canCampIn, dataOf, directionOf, npcsIn, shopHere, sparRules } from "@/shared/lib/engine";
import { GAME, LOOK } from "@/shared/lib/game";
import { SCREENS } from "@/shared/lib/screens";
import type { Option, ScreenView } from "@/shared/views/types";
import { featureText, heroLine } from "@/shared/views/utils";
import { waysOut } from "./utils";

/** Game menu = the room the hero stands in: where it is, what it looks like, the ways out, who there is to talk to, a sparring fight where the room has one, what there is to try, then the usual options (less the ones the game keeps for the camp or hides). */
export function menuView(t: Locale, game: GameState, campOnly: readonly CampOption[] = LOOK.campOnly ?? [], npcs: readonly string[] = npcsIn(game.room), canSpar: boolean = sparRules(game.room) !== undefined, hiddenOptions: readonly HideableOption[] = LOOK.hiddenOptions ?? [], directionTo: (to: string) => Direction | undefined = (to) => directionOf(game.room, to)): ScreenView {
  const { room, character: c } = game;
  const { scenario } = dataOf("rooms", room);
  const name = resolveName(t, { ref: "room", id: room });
  const description = entryOf(t.content.rooms, room)?.description ?? "";
  const areaName = (id: string) => resolveName(t, { ref: "area", id });
  const ways = waysOut(t, game, directionTo);
  // The ways with a direction are each an option; the rest are behind one, that asks where to.
  const walk: Option[] = [
    ...ways.filter(({ directed }) => directed).map(({ option }) => option),
    ...(ways.some(({ directed }) => !directed) ? [{ label: t.ui.options.walk, icon: "walk" as const, effect: { kind: "go" as const, screen: SCREENS.walk } }] : []),
  ];
  const talk = npcs.map(
    (id): Option => ({ label: t.ui.lines.talkTo(resolveName(t, { ref: "npc", id })), icon: "heroes", effect: { kind: "action", action: { type: "talk", npc: id } } }),
  );
  // With NPC shops, the shop is where they are; the first one in the room is who runs it.
  const trader = npcs.find((id) => GAME.npcs?.[id]?.shop !== undefined);
  const shop: Option[] = shopHere(room)
    ? [{ label: trader === undefined ? t.ui.options.shop : t.ui.lines.tradeWith(resolveName(t, { ref: "npc", id: trader })), icon: "shop", effect: { kind: "go", screen: SCREENS.shop } }]
    : [];
  const feature = featureText(t, game);
  const options: Option[] = [
    ...walk,
    ...talk,
    ...(canSpar ? [{ label: t.ui.options.spar, icon: "spar" as const, effect: { kind: "action" as const, action: { type: "spar" as const } } }] : []),
    ...(feature?.options ?? []),
    ...(canCampIn(room) ? [{ label: t.ui.options.makeCamp, icon: "camp" as const, effect: { kind: "action" as const, action: { type: "makeCamp" as const } } }] : []),
    { label: t.ui.options.map, icon: "map", effect: { kind: "go", screen: SCREENS.map } },
    { label: t.ui.options.character, icon: "character", effect: { kind: "go", screen: SCREENS.character } },
    { label: t.ui.options.inventory, icon: "inventory", effect: { kind: "go", screen: SCREENS.inventory } },
    ...shop,
    ...questsOption(t),
    { label: t.ui.options.log, icon: "log", effect: { kind: "go", screen: SCREENS.log } },
    { label: t.ui.options.help, icon: "help", effect: { kind: "help", from: SCREENS.menu } },
    { label: t.ui.options.save, icon: "save", effect: { kind: "save" } },
    { label: t.ui.options.mainMenu, icon: "mainMenu", effect: { kind: "go", screen: SCREENS.title } },
  ];
  return {
    title: name,
    tone: "info",
    lines: [t.ui.sheet.location(areaName(dataOf("scenarios", scenario).area), resolveName(t, { ref: "scenario", id: scenario })), description, ...(c ? [heroLine(t, c)] : []), ...(feature ? [feature.line] : []), ...(c && bossNear(room, c) ? [t.ui.lines.bossNear] : [])],
    options: options.filter(({ icon }) => ![...campOnly, ...hiddenOptions].some((id) => id === icon)),
    // Every way can be walked from here by typing where to.
    shortcuts: ways.flatMap(({ option, place, directed }) => {
      const label = t.ui.lines.walkTo(place);
      return [{ label, effect: option.effect }, { label: place, echo: directed ? option.label : label, effect: option.effect }];
    }),
  };
}
