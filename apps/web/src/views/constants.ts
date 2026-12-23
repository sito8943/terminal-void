import type { BattleMenu } from "./types";

/** Each face of the d20 watch roll is 5%. */
export const WATCH_DIE_PERCENT = 5;

export const BATTLE_ROOT: BattleMenu = { kind: "root" };

/** Rooms on the map: where the hero is, where they have been, and what they only saw from next door. */
export const MAP_MARKS = { here: "@", visited: "■", seen: "□" } as const;
