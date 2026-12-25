import { idsOf, isObj, list, num, obj, rowsOf, type Obj } from "../data";

export const blocksOf = (skill: Obj): Obj[] => list(skill.effects).map(obj);
export const rewardsOf = (feature: Obj): Obj[] => list(feature.rewards).map(obj);
export const dropsOf = (enemy: Obj): Obj[] => list(enemy.drops).map(obj);
/** The mechanics of an enemy that are objects, each with its place in the list. */
export const mechanicsOf = (enemy: Obj): [number, Obj][] => list(enemy.mechanics).flatMap((m, i) => (isObj(m) ? [[i, m] as [number, Obj]] : []));
export const maxLevelOf = (game: Obj): number | undefined => num(obj(game.rules).maxLevel);

/** Ids of the enemies that wait as the boss of a room or are marked as one. */
export const bossesOf = (game: Obj): string[] => rowsOf(game.enemies).filter(([, e]) => e.boss).map(([k]) => k);

/** The saves of a game without abilities. */
const PLAIN_SAVES: readonly string[] = ["dex", "con", "wis"];

/** The saves the game has: one per ability, or the plain three of a game without abilities. */
export const savesOf = (game: Obj): readonly string[] => {
  const abilities = idsOf(game.abilities);
  return abilities.length > 0 ? abilities : PLAIN_SAVES;
};
