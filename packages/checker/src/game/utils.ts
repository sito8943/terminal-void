import { idsOf, isObj, list, num, obj, rowsOf, textsOf, type Obj } from "../data";
import type { Reference } from "./types";

export const blocksOf = (skill: Obj): Obj[] => list(skill.effects).map(obj);
/** Every effect of the skills and the spells, with where it is. */
export const effectsIn = (game: Obj): { where: string; table: "skills" | "spells"; b: Obj }[] =>
  (["skills", "spells"] as const).flatMap((table) => rowsOf(game[table]).flatMap(([k, row]) => blocksOf(row).map((b, i) => ({ where: `${table}.${k}.effects[${i}]`, table, b }))));
export const rewardsOf = (feature: Obj): Obj[] => list(feature.rewards).map(obj);
/** What an NPC gives: rewards like a feature's. */
export const givesOf = (npc: Obj): Obj[] => list(npc.gives).map(obj);
export const dropsOf = (enemy: Obj): Obj[] => list(enemy.drops).map(obj);
/** The mechanics of an enemy that are objects, each with its place in the list. */
export const mechanicsOf = (enemy: Obj): [number, Obj][] => list(enemy.mechanics).flatMap((m, i) => (isObj(m) ? [[i, m] as [number, Obj]] : []));
/** The classes that learn a skill or spell, each with the level it says. */
export const learnersOf = (move: Obj): [string, unknown][] => Object.entries(obj(move.classes));
export const maxLevelOf = (game: Obj): number | undefined => num(obj(game.rules).maxLevel);

/** Ids of the enemies that wait as the boss of a room or are marked as one. */
export const bossesOf = (game: Obj): string[] => rowsOf(game.enemies).filter(([, e]) => e.boss).map(([k]) => k);

/** The saves of a game without stats. */
const PLAIN_SAVES: readonly string[] = ["dex", "con", "wis"];

/** The saves the game has: one per stat, or the plain three of a game without stats. */
export const savesOf = (game: Obj): readonly string[] => {
  const stats = idsOf(game.stats);
  return stats.length > 0 ? stats : PLAIN_SAVES;
};

/** The damage types a `weak`, `resists`, `immune` or `absorbs` names: a list, or a table of percents by type (weak and resists). */
export const defenseIds = (value: unknown, where: string): { where: string; id: unknown }[] =>
  isObj(value) ? Object.keys(value).map((id) => ({ where: `${where}.${id}`, id })) : textsOf(value, where);

/** The damage types the effects of skills and spells deal as their own, with where each is. */
export const blockTypesOf = (game: Obj): Reference[] => effectsIn(game).flatMap(({ where, b }) => (b.damageType === undefined ? [] : [{ where: `${where}.damageType`, id: b.damageType }]));

/** The `forms` of a shapeshift: enemy ids by level. */
export const formsOf = (block: Obj): [string, unknown][] => Object.entries(obj(block.forms));
