// Validation of external save data. Every parser returns null on invalid input.
// Older formats name content ("War Hammer"); they are migrated to ids ("war_hammer").

import { winLegendary } from "../character";
import { ENEMIES, ITEMS, WEAPONS, type EnemyTemplate } from "../data";
import { flat } from "../dice";
import { maxHp, maxMp } from "../stats";
import type { Character, ClassStats, Dice, Item, Message, Weapon } from "../types";
import { STAT_KEYS, TONES } from "./constants";
import type { Obj } from "./types";

export const isObject = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
export const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
export const isStr = (v: unknown): v is string => typeof v === "string";

/** "War Hammer" → "war_hammer". */
export const toId = (name: string): string => name.trim().toLowerCase().replace(/\s+/g, "_");

/** `id`, or an id derived from a legacy `name`. */
const idOf = (v: Obj): string | null => (isStr(v.id) ? v.id : isStr(v.name) ? toId(v.name) : null);

export function parseStats(v: unknown): ClassStats | null {
  if (!isObject(v)) return null;
  const id = idOf(v);
  if (!id || !STAT_KEYS.every((k) => isNum(v[k]))) return null;
  const stats = Object.fromEntries(STAT_KEYS.map((k) => [k, v[k]])) as Omit<ClassStats, "id">;
  return { id, ...stats };
}

export function parseDice(v: unknown): Dice | null {
  if (!isObject(v) || !isNum(v.count) || !isNum(v.sides) || !isNum(v.bonus)) return null;
  return { count: v.count, sides: v.sides, bonus: v.bonus };
}

/**
 * Dice, or a legacy flat number: known content gets its current dice (bow 4 → 1d6+1),
 * unknown content keeps the flat value.
 */
function parseAmount(v: unknown, current: Dice | undefined): Dice | null {
  if (isNum(v)) return current ? { ...current } : flat(v);
  return parseDice(v);
}

/** Known weapons load as they are now (dice, crit, DEF), so older saves get balance changes too. */
export function parseWeapon(v: unknown): Weapon | null {
  if (!isObject(v)) return null;
  const id = idOf(v);
  const known = (WEAPONS as Record<string, Weapon>)[id ?? ""];
  const damage = parseAmount(v.damage, known?.damage);
  if (!id || !damage) return null;
  return known ? { ...known, damage: { ...known.damage } } : { id, damage };
}

/** The bag's weapons. Missing in older saves; broken or repeated ones are left out. */
export function parseSpareWeapons(v: unknown, equipped: Weapon): Weapon[] {
  if (!Array.isArray(v)) return [];
  const seen = new Set([equipped.id]);
  return v.map(parseWeapon).filter((w): w is Weapon => w !== null && !seen.has(w.id) && !!seen.add(w.id));
}

export function parseItem(v: unknown): Item | null {
  if (!isObject(v) || v.type !== "potion" || !isObject(v.effect)) return null;
  const id = idOf(v);
  if (!id) return null;
  const known = (ITEMS as Record<string, Item>)[id]?.effect;
  const hp = v.effect.hp === undefined ? null : parseAmount(v.effect.hp, known?.hp);
  const mp = v.effect.mp === undefined ? null : parseAmount(v.effect.mp, known?.mp);
  return { id, type: "potion", effect: { ...(hp && { hp }), ...(mp && { mp }) } };
}

/** Known prefab enemies become ids; unknown names (e.g. D&D API monsters) are kept as-is. */
const enemyRef = (name: string): string => (toId(name) in ENEMIES ? toId(name) : name);

export function parseCharacter(v: unknown): Character | null {
  if (!isObject(v) || !isStr(v.name)) return null;
  const stats = parseStats(v.stats);
  const weapon = parseWeapon(v.weapon);
  if (!stats || !weapon || !Array.isArray(v.inventory)) return null;
  const inventory = v.inventory.map(parseItem);
  if (inventory.some((i) => i === null)) return null;
  if (![v.level, v.hp, v.mp, v.xp, v.gold].every(isNum)) return null;
  if (!Array.isArray(v.defeatedEnemies) || !v.defeatedEnemies.every(isStr)) return null;
  const character: Character = {
    name: v.name,
    stats,
    weapon,
    spareWeapons: parseSpareWeapons(v.spareWeapons, weapon),
    inventory: inventory as Item[],
    level: v.level as number,
    hp: v.hp as number,
    mp: v.mp as number,
    xp: v.xp as number,
    gold: v.gold as number,
    defeatedEnemies: [...new Set((v.defeatedEnemies as string[]).map(enemyRef))].sort(),
  };
  // Heroes who beat the boss before it had a reward get it now.
  const beatBoss = character.defeatedEnemies.some((id) => (ENEMIES as Record<string, EnemyTemplate>)[id]?.boss);
  return (beatBoss && winLegendary(character)?.character) || character;
}

/** Keeps only well-formed log messages (key + params object + known tone). */
export function parseLog(v: unknown): Message[] {
  if (!Array.isArray(v)) return [];
  return v.filter(
    (m): m is Message =>
      isObject(m) && isStr(m.key) && isObject(m.params) && (TONES as readonly unknown[]).includes(m.tone),
  );
}

/** Python midterm save (snake_case, Character.to_dict). */
export function fromPythonSave(d: Obj): Character | null {
  const c = d.cclass;
  if (!isObject(c) || !isObject(d.inventory)) return null;
  const level = isNum(d.level) ? d.level : 1;
  const items = Array.isArray(d.inventory.items) ? d.inventory.items : [];

  const stats = parseStats({
    name: c.name,
    hp: c.hp,
    mp: c.mp,
    atk: c.atk,
    defense: c.defense,
    hpMultiplier: c.hp_multiplier,
    mpMultiplier: c.mp_multiplier,
    atkMultiplier: c.atk_multiplier,
    defenseMultiplier: c.defense_multiplier,
  });
  if (!stats) return null;

  return parseCharacter({
    name: d.name,
    stats,
    weapon: d.weapon,
    inventory: items.map((i: unknown) => (isObject(i) ? { name: i.name, type: i.item_type, effect: i.effect } : null)),
    level,
    hp: isNum(d.hp) ? d.hp : maxHp(stats, level),
    mp: isNum(d.mp) ? d.mp : maxMp(stats, level),
    xp: isNum(d.xp) ? d.xp : 0,
    gold: isNum(d.gold) ? d.gold : 0,
    defeatedEnemies: Array.isArray(d.defeated_enemies) ? d.defeated_enemies : [],
  });
}
