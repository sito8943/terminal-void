import type { HelpTopic } from "../lang";
import type { BattleMenu, MapStop } from "./types";

/** Each face of the d20 watch roll is 5%. */
export const WATCH_DIE_PERCENT = 5;

export const BATTLE_ROOT: BattleMenu = { kind: "root" };

/** Rooms on the map: where the hero is, where they have been, and what they only saw from next door. */
export const MAP_MARKS = { here: "@", visited: "■", seen: "□" } as const satisfies Record<MapStop["state"], string>;

/** The topics of "How to play", in order. */
export const HELP_TOPICS: readonly HelpTopic[] = ["dice", "attack", "hp", "turn", "advantage", "magic", "camp", "levels"];
