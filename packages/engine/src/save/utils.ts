// Validation of external save data. Every parser returns null on invalid input.

import { maxHp, maxMp } from "../stats";
import type { Character, ClassStats, Item, Weapon } from "../types";
import { STAT_KEYS } from "./constants";
import type { Obj } from "./types";

export const isObject = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
export const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
export const isStr = (v: unknown): v is string => typeof v === "string";

export function parseStats(v: unknown): ClassStats | null {
  if (!isObject(v) || !isStr(v.name)) return null;
  if (!STAT_KEYS.every((k) => isNum(v[k]))) return null;
  return v as unknown as ClassStats;
}

export function parseWeapon(v: unknown): Weapon | null {
  return isObject(v) && isStr(v.name) && isNum(v.damage) ? { name: v.name, damage: v.damage } : null;
}

export function parseItem(v: unknown): Item | null {
  if (!isObject(v) || !isStr(v.name) || v.type !== "potion" || !isObject(v.effect)) return null;
  const { hp, mp } = v.effect;
  return {
    name: v.name,
    description: isStr(v.description) ? v.description : "",
    type: "potion",
    effect: { ...(isNum(hp) && { hp }), ...(isNum(mp) && { mp }) },
  };
}

export function parseCharacter(v: unknown): Character | null {
  if (!isObject(v) || !isStr(v.name)) return null;
  const stats = parseStats(v.stats);
  const weapon = parseWeapon(v.weapon);
  if (!stats || !weapon || !Array.isArray(v.inventory)) return null;
  const inventory = v.inventory.map(parseItem);
  if (inventory.some((i) => i === null)) return null;
  if (![v.level, v.hp, v.mp, v.xp, v.gold].every(isNum)) return null;
  if (!Array.isArray(v.defeatedEnemies) || !v.defeatedEnemies.every(isStr)) return null;
  return {
    name: v.name,
    stats,
    weapon,
    inventory: inventory as Item[],
    level: v.level as number,
    hp: v.hp as number,
    mp: v.mp as number,
    xp: v.xp as number,
    gold: v.gold as number,
    defeatedEnemies: [...new Set(v.defeatedEnemies as string[])].sort(),
  };
}

// --- Python midterm save (snake_case, Character.to_dict) ---

export function fromPythonSave(d: Obj): Character | null {
  const c = d.cclass;
  if (!isObject(c) || !isObject(d.inventory)) return null;
  const level = isNum(d.level) ? d.level : 1;
  const items = Array.isArray(d.inventory.items) ? d.inventory.items : [];

  const draft = {
    name: d.name,
    stats: {
      name: c.name,
      hp: c.hp,
      mp: c.mp,
      atk: c.atk,
      defense: c.defense,
      hpMultiplier: c.hp_multiplier,
      mpMultiplier: c.mp_multiplier,
      atkMultiplier: c.atk_multiplier,
      defenseMultiplier: c.defense_multiplier,
    },
    weapon: d.weapon,
    inventory: items.map((i: unknown) =>
      isObject(i) ? { name: i.name, description: i.description, type: i.item_type, effect: i.effect } : null,
    ),
    level,
    hp: 0,
    mp: 0,
    xp: isNum(d.xp) ? d.xp : 0,
    gold: isNum(d.gold) ? d.gold : 0,
    defeatedEnemies: Array.isArray(d.defeated_enemies) ? d.defeated_enemies : [],
  };
  const stats = parseStats(draft.stats);
  if (!stats) return null;
  draft.hp = isNum(d.hp) ? d.hp : maxHp(stats, level);
  draft.mp = isNum(d.mp) ? d.mp : maxMp(stats, level);
  return parseCharacter(draft);
}
