import { entryOf, type Direction, type GameState } from "@terminal-void/engine";
import type { CampOption, HideableOption } from "@terminal-void/look";
import { questsOption } from "@/features/quests";
import { resolveName, type Locale } from "@/lang";
import { areaOf, bossIn, bossNear, canCampIn, dataOf, directionOf, npcsIn, shopHere, sparRules } from "@/shared/lib/engine";
import { GAME, LOOK } from "@/shared/lib/game";
import { SCREENS } from "@/shared/lib/screens";
import type { Option, ScreenView } from "@/shared/views/types";
import { featureText, heroLine } from "@/shared/views/utils";
import { DIRECTION_WORDS } from "./constants";

/** Game menu = the room the hero stands in: where it is, what it looks like, its exits, who there is to talk to, a sparring fight where the room has one, what there is to try, then the usual options (less the ones the game keeps for the camp or hides). */
export function menuView(t: Locale, game: GameState, campOnly: readonly CampOption[] = LOOK.campOnly ?? [], npcs: readonly string[] = npcsIn(game.room), canSpar: boolean = sparRules(game.room) !== undefined, hiddenOptions: readonly HideableOption[] = LOOK.hiddenOptions ?? [], directionTo: (to: string) => Direction | undefined = (to) => directionOf(game.room, to)): ScreenView {
  const { room, character: c } = game;
  const { scenario, exits } = dataOf("rooms", room);
  const name = resolveName(t, { ref: "room", id: room });
  const description = entryOf(t.content.rooms, room)?.description ?? "";
  const areaName = (id: string) => resolveName(t, { ref: "area", id });
  const ways = exits.map((to) => {
    const direction = directionTo(to);
    const place = resolveName(t, { ref: "room", id: to });
    const mark = c && bossIn(to, c) ? ("boss" as const) : areaOf(to) !== areaOf(room) ? ("leave" as const) : undefined;
    const option: Option = {
      label: direction ? `${t.ui.options[DIRECTION_WORDS[direction]]} · ${place}` : t.ui.lines.walkTo(place),
      ...(areaOf(to) !== areaOf(room) && { detail: t.ui.lines.areaLevels(areaName(areaOf(to)), ...dataOf("areas", areaOf(to)).levels) }),
      // With a direction, the icon says the way, and what else it is goes apart.
      icon: direction ? DIRECTION_WORDS[direction] : (mark ?? "walk"),
      ...(direction && mark && { mark }),
      effect: { kind: "action", action: { type: "move", to } },
    };
    return { option, shortcut: direction ? { label: t.ui.lines.walkTo(place), effect: option.effect } : undefined };
  });
  const walk = ways.map(({ option }) => option);
  const talk = npcs.map(
    (id): Option => ({ label: t.ui.lines.talkTo(resolveName(t, { ref: "npc", id })), icon: "heroes", effect: { kind: "action", action: { type: "talk", npc: id } } }),
  );
  // With NPC shops, the shop is where they are; the first one in the room is who runs it.
  const trader = npcs.find((id) => GAME.npcs?.[id]?.shop !== undefined);
  const shop: Option[] = shopHere(room)
    ? [{ label: trader === undefined ? t.ui.options.shop : t.ui.lines.tradeWith(resolveName(t, { ref: "npc", id: trader })), icon: "shop", effect: { kind: "go", screen: SCREENS.shop } }]
    : [];
  const feature = featureText(t, game);
  // Just offered a quest: the answer comes first.
  const answer: Option[] = game.offer
    ? [
        { label: t.ui.options.acceptQuest, icon: "accept", effect: { kind: "action", action: { type: "acceptQuest" } } },
        { label: t.ui.options.declineQuest, icon: "decline", effect: { kind: "action", action: { type: "declineQuest" } } },
      ]
    : [];
  const options: Option[] = [
    ...answer,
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
    // A way with a direction can also be typed by its room, and "Not now" as a plain no.
    shortcuts: [
      ...ways.flatMap(({ shortcut }) => shortcut ?? []),
      ...(game.offer ? [{ label: t.ui.lines.declineCommand, effect: { kind: "action" as const, action: { type: "declineQuest" as const } } }] : []),
    ],
  };
}
