import { list, num, obj, rowsOf, type Obj } from "../data";

export const blocksOf = (skill: Obj): Obj[] => list(skill.effects).map(obj);
export const rewardsOf = (feature: Obj): Obj[] => list(feature.rewards).map(obj);
export const dropsOf = (enemy: Obj): Obj[] => list(enemy.drops).map(obj);
export const maxLevelOf = (game: Obj): number | undefined => num(obj(game.rules).maxLevel);

/** Ids of the enemies that wait as the boss of a room or are marked as one. */
export const bossesOf = (game: Obj): string[] => rowsOf(game.enemies).filter(([, e]) => e.boss).map(([k]) => k);
