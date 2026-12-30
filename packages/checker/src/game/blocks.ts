// The fields of the blocks of a skill, and the uses a skill has or borrows.

import { isObj, list, num, obj, rowsOf, str, type Obj } from "../data";
import { error, suggestion, warning } from "../report";
import type { Problem } from "../types";
import { blocksOf, formsOf, maxLevelOf, savesOf } from "./utils";

const whole = (value: unknown, from: number): boolean => Number.isInteger(value) && Number(value) >= from;

/** A field that can be left out, but has to be a whole number. */
const optionalWhole = (where: string, value: unknown, from: number, what: string): Problem[] =>
  value === undefined || whole(value, from) ? [] : [error(where, `${what}: a whole number, ${from} or more, or leave it out. It is ${JSON.stringify(value)}.`)];

/** A stat by its id. Which stats there are, the references say. */
const statId = (where: string, value: unknown): Problem[] => (str(value) === undefined ? [error(where, `This is the id of a stat, like "cha". It is ${JSON.stringify(value)}.`)] : []);
const optionalStat = (where: string, value: unknown): Problem[] => (value === undefined ? [] : statId(where, value));

/** A table by level: each key a level the hero can reach. */
function byLevels(game: Obj, where: string, value: unknown, what: string): Problem[] {
  if (value === undefined) return [];
  if (!isObj(value) || Object.keys(value).length === 0) return [error(where, `This is ${what} by the level it comes at, like { "5": … }.`)];
  const most = maxLevelOf(game);
  return Object.keys(value).flatMap((level) =>
    whole(Number(level), 1) && (most === undefined || Number(level) <= most) ? [] : [error(`${where}.${level}`, `This is a hero level, from 1${most === undefined ? "" : ` to ${most} (maxLevel)`}.`)],
  );
}

function heal(where: string, at: string, s: Obj, b: Obj): Problem[] {
  const out = [...optionalWhole(`${at}.perLevel`, b.perLevel, 0, "HP for each level"), ...optionalStat(`${at}.stat`, b.stat)];
  const upTo = num(b.upTo);
  if (b.upTo !== undefined && !(upTo !== undefined && upTo > 0 && upTo <= 1)) out.push(error(`${at}.upTo`, `The share of the max HP it heals up to: above 0, up to 1 (0.5 is half). It is ${JSON.stringify(b.upTo)}.`));
  if (b.points !== undefined && typeof b.points !== "boolean") out.push(error(`${at}.points`, `This is true or false. It is ${JSON.stringify(b.points)}.`));
  if (b.points === true) {
    if (s.uses === undefined && s.sharesUses === undefined) out.push(error(`${where}.uses`, `With "points" its uses are the HP of the pool. Add "uses", like { "perLevel": 5 }.`));
    const others = ["dice", "perLevel", "stat"].filter((field) => b[field] !== undefined);
    if (others.length > 0) out.push(error(`${at}.points`, `A pool gives back what is missing. Remove ${others.map((field) => `"${field}"`).join(", ")}, or "points".`));
  } else if (b.dice === undefined && !b.perLevel && b.stat === undefined) {
    out.push(error(at, `It heals nothing. Add "dice", "perLevel", "stat" or "points".`));
  }
  return out;
}

/** The save of an enemy against a skill, and the stat of the hero it is against. */
function saveAgainst(game: Obj, where: string, { save, dcStat }: Obj): Problem[] {
  const known = savesOf(game);
  const name = str(save) ?? "";
  return [...(known.includes(name) ? [] : [error(`${where}.save`, `There is no save "${name}". ${suggestion(name, known)}`)]), ...statId(`${where}.dcStat`, dcStat)];
}

/** What the attacker risks when a reduced hit goes back to it. */
function sendsBack(game: Obj, where: string, value: unknown): Problem[] {
  const { byLevel, stat, spends } = obj(value);
  const payer = obj(Object.fromEntries(rowsOf(game.skills))[str(spends) ?? ""]);
  return [
    ...byLevels(game, `${where}.byLevel`, byLevel, "the dice"),
    ...optionalStat(`${where}.stat`, stat),
    ...saveAgainst(game, where, obj(value)),
    // A skill that isn't there, the references say.
    ...(Object.keys(payer).length > 0 && payer.uses === undefined && payer.sharesUses === undefined ? [error(`${where}.spends`, `"${str(spends) ?? ""}" has no "uses" to spend. Give it "uses", name another skill, or remove "spends".`)] : []),
  ];
}

function block(game: Obj, where: string, at: string, s: Obj, b: Obj): Problem[] {
  switch (b.do) {
    case "heal":
      return heal(where, at, s, b);
    case "moreAttacks": {
      const alone = ["byLevel", "damageType"].filter((field) => b[field] !== undefined && b.damage === undefined);
      return [
        ...alone.map((field) => error(`${at}.${field}`, `"${field}" goes with "damage", the dice of the unarmed strikes. Add "damage", or remove it.`)),
        ...byLevels(game, `${at}.byLevel`, b.byLevel, "the dice"),
      ];
    }
    case "damage":
      return [
        ...(s.target === "enemy" ? [] : [error(`${where}.target`, `"damage" needs an enemy to hurt. Set target: "enemy".`)]),
        ...byLevels(game, `${at}.byLevel`, b.byLevel, "the dice"),
        ...optionalWhole(`${at}.perLevel`, b.perLevel, 0, "More damage for each level"),
        ...optionalStat(`${at}.stat`, b.stat),
        ...saveAgainst(game, at, b),
        ...(b.onSave === undefined || b.onSave === "none" ? [] : [error(`${at}.onSave`, `This is "none" (nothing on a save), or leave it out for half. It is ${JSON.stringify(b.onSave)}.`)]),
      ];
    case "inspire":
    case "cutRoll":
      return byLevels(game, `${at}.byLevel`, b.byLevel, "the dice");
    case "shapeshift":
      return [
        ...(formsOf(b).length === 0 ? [error(`${at}.forms`, `The beasts the hero takes, by the level they come at: { "2": "<enemy id>" }.`)] : byLevels(game, `${at}.forms`, b.forms, "the enemy ids")),
        ...optionalWhole(`${at}.perLevel`, b.perLevel, 0, "Temporary HP for each level"),
      ];
    case "healOnKill": {
      const out = [
        ...optionalWhole(`${at}.hp`, b.hp, 0, "The HP the hero gets back when an enemy falls"),
        ...optionalWhole(`${at}.perLevel`, b.perLevel, 0, "More HP for each level of the hero"),
        ...optionalStat(`${at}.stat`, b.stat),
      ];
      if (b.hp === undefined && b.perLevel === undefined && b.stat === undefined) out.push(error(`${at}.hp`, `Say what the hero gets back when an enemy falls: "hp" (a whole number, 0 or more), "perLevel" or "stat".`));
      if (b.temporary !== undefined && typeof b.temporary !== "boolean") out.push(error(`${at}.temporary`, `This is true or false. It is ${JSON.stringify(b.temporary)}.`));
      return out;
    }
    case "spellBonus":
      return statId(`${at}.stat`, b.stat);
    case "unarmored":
      return [
        ...(whole(b.base, 1) ? [] : [error(`${at}.base`, `The armor before the modifiers: a whole number, like 10. It is ${JSON.stringify(b.base)}.`)]),
        ...(Array.isArray(b.stats) && list(b.stats).every((id) => str(id) !== undefined) ? [] : [error(`${at}.stats`, `The stats whose modifiers it adds: a list of ids, like ["dex", "wis"].`)]),
      ];
    case "reduceHit":
      return [
        ...(s.cost === "reaction" ? [] : [error(`${where}.cost`, `"reduceHit" works by itself when the hero is hit. Set cost: "reaction".`)]),
        ...optionalWhole(`${at}.perLevel`, b.perLevel, 0, "Less damage for each level"),
        ...optionalStat(`${at}.stat`, b.stat),
        ...(b.types === undefined || (Array.isArray(b.types) && b.types.length > 0) ? [] : [error(`${at}.types`, `A list of damage types or groups, like ["slashing"], or leave it out.`)]),
        ...(b.sendsBack === undefined ? [] : sendsBack(game, `${at}.sendsBack`, b.sendsBack)),
      ];
    default:
      return [];
  }
}

export const blocks = (game: Obj, where: string, s: Obj): Problem[] => blocksOf(s).flatMap((b, i) => block(game, where, `${where}.effects[${i}]`, s, b));

/** `uses` as a number or a table that grows, `sharesUses` and `spends`. */
export function uses(game: Obj, key: string, s: Obj): Problem[] {
  const where = `skills.${key}`;
  const out: Problem[] = [];
  if (isObj(s.uses)) {
    const { perLevel, stat } = s.uses;
    const known = ["perLevel", "stat"];
    out.push(...Object.keys(s.uses).filter((name) => !known.includes(name)).map((name) => error(`${where}.uses.${name}`, `Uses have no "${name}". ${suggestion(name, known)}`)));
    if (perLevel === undefined && stat === undefined) out.push(error(`${where}.uses`, `It doesn't say how many: add "perLevel", "stat" or both, or write a number.`));
    out.push(...optionalWhole(`${where}.uses.perLevel`, perLevel, 1, "Uses for each level"), ...optionalStat(`${where}.uses.stat`, stat));
  } else if (s.uses !== undefined && !whole(s.uses, 1)) {
    out.push(error(`${where}.uses`, `It has to be a whole number, 1 or more, or grow: { "perLevel": 5 } or { "stat": "cha" }. Without a limit, leave it out.`));
  }
  if (s.sharesUses !== undefined) {
    const shared = str(s.sharesUses) ?? "";
    const pool = obj(Object.fromEntries(rowsOf(game.skills))[shared]);
    // A skill that isn't there, the references say.
    if (shared === key) out.push(error(`${where}.sharesUses`, `It can't share its own uses. Give it "uses", or name another skill.`));
    else if (Object.keys(pool).length > 0 && pool.sharesUses !== undefined) out.push(error(`${where}.sharesUses`, `"${shared}" shares the uses of another skill too. Name the one that has them.`));
    else if (Object.keys(pool).length > 0 && pool.uses === undefined) out.push(error(`${where}.sharesUses`, `"${shared}" has no "uses" to share. Give it "uses", or name another skill.`));
    if (s.uses !== undefined) out.push(warning(`${where}.uses`, `It spends the uses of "${shared}", so its own don't count. Remove "uses" or "sharesUses".`));
  }
  if (s.spends !== undefined) {
    if (!whole(s.spends, 1)) out.push(error(`${where}.spends`, `How many uses it takes each time: a whole number, 1 or more. It is ${JSON.stringify(s.spends)}.`));
    if (s.uses === undefined && s.sharesUses === undefined) out.push(error(`${where}.spends`, `It has no uses to spend. Add "uses" or "sharesUses", or remove "spends".`));
  }
  return out;
}
