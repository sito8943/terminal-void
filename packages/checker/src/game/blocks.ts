// The fields of the effects of skills and spells, and the uses a skill has or borrows.

import { isObj, list, num, obj, rowsOf, str, type Obj } from "../data";
import { error, suggestion, warning } from "../report";
import type { Problem } from "../types";
import { namedCondition } from "./conditions";
import { kindOf } from "./effects";
import { DAMAGE_CONDITIONS } from "./constants";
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

const optionalFlag = (where: string, value: unknown): Problem[] => (value === undefined || typeof value === "boolean" ? [] : [error(where, `This is true or false. It is ${JSON.stringify(value)}.`)]);

const AMOUNT = ["dice", "perLevel", "stat"];
const hasAmount = (b: Obj): boolean => AMOUNT.some((field) => b[field] !== undefined && b[field] !== 0);

/** What an effect adds up: dice (which the numbers check), `perLevel` and the modifier of `stat`. One of them is enough. */
const amount = (game: Obj, at: string, b: Obj, what: string): Problem[] => [
  ...byLevels(game, `${at}.byLevel`, b.byLevel, "the dice"),
  ...(b.byLevel !== undefined && b.dice === undefined ? [error(`${at}.byLevel`, `These dice take the place of "dice" as the hero grows. Add "dice", or remove it.`)] : []),
  ...optionalWhole(`${at}.perLevel`, b.perLevel, 0, "How much more for each level"),
  ...optionalStat(`${at}.stat`, b.stat),
  ...(hasAmount(b) ? [] : [error(`${at}.dice`, `Say ${what}: "dice", "perLevel" (for each level), "stat" (its modifier), or several.`)]),
];

/** Effects that do one thing or another: exactly one of these fields, the most usual first. */
function oneOf(at: string, b: Obj, choices: Readonly<Record<string, string>>): Problem[] {
  const said = Object.keys(choices).filter((field) => b[field] !== undefined);
  if (said.length > 1) return [error(`${at}.${said[1] ?? ""}`, `It does one thing: keep one of ${said.map((field) => `"${field}"`).join(" and ")}. For both, add another effect.`)];
  const known = Object.entries(choices).map(([field, what]) => `"${field}" (${what})`).join(" or ");
  return said.length === 1 ? [] : [error(`${at}.${Object.keys(choices)[0] ?? ""}`, `It doesn't say what it does. Add ${known}.`)];
}

/** What works against a hit costs a reaction. One that the player uses has its own problem. */
const reacts = (where: string, s: Obj): Problem[] => (s.cost === "passive" ? [error(`${where}.cost`, `It works against a hit, and takes the hero's reaction. Set cost: "reaction".`)] : []);

/** The word that says which way a roll goes. */
const gives = (at: string, b: Obj, word: string): Problem[] => (b.gives === undefined || b.gives === word ? [] : [error(`${at}.gives`, `Here this is "${word}". It is ${JSON.stringify(b.gives)}.`)]);

/** A number of the d20. */
const onD20 = (where: string, value: unknown, what: string): Problem[] => (value === undefined || (whole(value, 2) && Number(value) <= 20) ? [] : [error(where, `${what}: a whole number, from 2 to 20. It is ${JSON.stringify(value)}.`)]);

function heal(where: string, at: string, s: Obj, b: Obj): Problem[] {
  if (b.share !== undefined) return [error(`${at}.when`, `"share" gives back a part of the damage of a hit. Add when: "hit".`)];
  const out = [...optionalWhole(`${at}.perLevel`, b.perLevel, 0, "HP for each level"), ...optionalStat(`${at}.stat`, b.stat), ...optionalFlag(`${at}.points`, b.points), ...optionalFlag(`${at}.temporary`, b.temporary)];
  const upTo = num(b.upTo);
  if (b.upTo !== undefined && !(upTo !== undefined && upTo > 0 && upTo <= 1)) out.push(error(`${at}.upTo`, `The share of the max HP it heals up to: above 0, up to 1 (0.5 is half). It is ${JSON.stringify(b.upTo)}.`));
  if (b.points === true) {
    if (s.uses === undefined && s.sharesUses === undefined) out.push(error(`${where}.uses`, `With "points" its uses are the HP of the pool. Add "uses", like { "perLevel": 5 }.`));
    const others = AMOUNT.filter((field) => b[field] !== undefined);
    if (others.length > 0) out.push(error(`${at}.points`, `A pool gives back what is missing. Remove ${others.map((field) => `"${field}"`).join(", ")}, or "points".`));
  } else if (!hasAmount(b)) {
    out.push(error(at, `It heals nothing. Add "dice", "perLevel", "stat", "points", or "share" of a hit.`));
  }
  return out;
}

/** A part of the damage of the same skill or spell. */
function drain(at: string, b: Obj): Problem[] {
  const others = [...AMOUNT, "byLevel", "points"].filter((field) => b[field] !== undefined);
  if (b.share === undefined) return [error(`${at}.share`, `When the damage lands, it gives back a part of it: "share", like 0.5 for half.`)];
  return others.length > 0 ? [error(`${at}.share`, `It gives back a part of the damage. Remove ${others.map((field) => `"${field}"`).join(", ")}, or "share".`)] : [];
}

/** A save by its id. */
function saveId(game: Obj, where: string, save: unknown): Problem[] {
  const known = savesOf(game);
  const name = str(save) ?? "";
  return known.includes(name) ? [] : [error(where, `There is no save "${name}". ${suggestion(name, known)}`)];
}

/** The save of an enemy against a skill, and the stat of the hero it is against. */
const saveAgainst = (game: Obj, where: string, { save, dcStat }: Obj): Problem[] => [...saveId(game, `${where}.save`, save), ...statId(`${where}.dcStat`, dcStat)];

/** The save of an effect, which can be left out: one, or several of which it takes the best. Without `dcStat` it is against the save DC of the spells. */
const optionalSave = (game: Obj, at: string, { save, dcStat }: Obj, several = false): Problem[] => [
  ...(save === undefined
    ? []
    : !Array.isArray(save)
      ? saveId(game, `${at}.save`, save)
      : several && save.length > 0
        ? save.flatMap((id) => saveId(game, `${at}.save`, id))
        : [error(`${at}.save`, several ? `The saves it picks the best of: ids like ["str", "dex"]. Use: ${savesOf(game).join(", ")}.` : `Damage has one save. Write its id: ${savesOf(game).join(", ")}.`)]),
  ...optionalStat(`${at}.dcStat`, dcStat),
  ...(save === undefined && dcStat !== undefined ? [error(`${at}.dcStat`, `It is the stat of the DC of a save, and there is none. Add "save", or remove it.`)] : []),
];

/** How many enemies it reaches at most. */
const reach = (at: string, b: Obj): Problem[] => [
  ...optionalWhole(`${at}.maxTargets`, b.maxTargets, 1, "How many enemies it reaches at most"),
  ...(b.maxTargets !== undefined && b.to !== "enemies" ? [error(`${at}.maxTargets`, `It counts the enemies it reaches. Set to: "enemies", or remove it.`)] : []),
];

function damage(game: Obj, at: string, b: Obj): Problem[] {
  const out = [
    ...amount(game, at, b, "how much it hurts"),
    ...optionalSave(game, at, b),
    ...reach(at, b),
    ...optionalWhole(`${at}.hits`, b.hits, 1, "How many times it hits"),
  ];
  if (b.roll !== undefined && b.roll !== "attack") out.push(error(`${at}.roll`, `This is "attack" (it rolls to hit), or leave it out: then the enemy makes its "save", or it always lands. It is ${JSON.stringify(b.roll)}.`));
  if (b.roll !== undefined && b.save !== undefined) out.push(error(`${at}.save`, `It rolls to attack or the enemy saves, not both. Remove "roll" or "save".`));
  if (b.onSave !== undefined) {
    if (b.onSave !== "none") out.push(error(`${at}.onSave`, `This is "none" (nothing on a save), or leave it out for half. It is ${JSON.stringify(b.onSave)}.`));
    else if (b.save === undefined) out.push(error(`${at}.onSave`, `It says what a save leaves of the damage, and there is none. Add "save": ${savesOf(game).join(", ")}.`));
  }
  if (b.hits !== undefined && b.save !== undefined) out.push(error(`${at}.hits`, `Enemies save once against all of it. Remove "hits" or "save".`));
  return out;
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

/** Damage on a hit: when it comes, or the spell it is part of. */
function hitDamage(game: Obj, at: string, b: Obj): Problem[] {
  const own = ["dice", "byLevel", "damageType", "if", "while", "oncePerTurn", "moreDieEvery", "spells"].filter((field) => b[field] !== undefined);
  const name = str(b.if) ?? "";
  return [
    ...amount(game, at, b, "how much more the hit does"),
    ...(b.spell !== undefined && own.length > 0 ? [error(`${at}.spell`, `It is part of the damage of that spell: only "perLevel" and "stat" count. Remove ${own.map((field) => `"${field}"`).join(", ")}, or "spell".`)] : []),
    ...(b.if === undefined || DAMAGE_CONDITIONS.includes(name) ? [] : [error(`${at}.if`, `There is no "${name}" to wait for. ${suggestion(name, DAMAGE_CONDITIONS)} For every hit, leave it out.`)]),
    ...(b.while === undefined ? [] : namedCondition(game, `${at}.while`, b.while)),
    ...optionalFlag(`${at}.oncePerTurn`, b.oncePerTurn),
    ...optionalFlag(`${at}.spells`, b.spells),
    ...optionalWhole(`${at}.moreDieEvery`, b.moreDieEvery, 1, "One more die every this many levels"),
  ];
}

/** Armor of the hero's own. */
const ownArmor = (at: string, b: Obj): Problem[] => [
  ...(b.base === undefined && b.ac === undefined ? [error(`${at}.base`, `Say what armor it gives: "base" (the armor before the modifiers of "stats", like 10) or "ac" (more armor on top of any).`)] : []),
  ...optionalWhole(`${at}.base`, b.base, 1, "The armor before the modifiers"),
  ...optionalWhole(`${at}.ac`, b.ac, 1, "The armor it adds on top of any"),
  ...(b.stats === undefined || (Array.isArray(b.stats) && list(b.stats).every((id) => str(id) !== undefined)) ? [] : [error(`${at}.stats`, `The stats whose modifiers it adds: a list of ids, like ["dex", "wis"].`)]),
  ...(b.stats !== undefined && b.base === undefined ? [error(`${at}.stats`, `Their modifiers go on top of "base". Add it, or remove "stats".`)] : []),
];

function lessDamage(game: Obj, where: string, at: string, s: Obj, b: Obj): Problem[] {
  return [
    ...reacts(where, s),
    ...(b.takes === undefined ? amount(game, at, b, `how much less of the hit the hero takes (or "takes", the share of it, like 0.5)`) : []),
    ...(b.takes !== undefined && hasAmount(b) ? [error(`${at}.takes`, `The hero takes a share of the hit, or some points less of it. Keep "takes", or ${AMOUNT.filter((field) => b[field] !== undefined).map((field) => `"${field}"`).join(", ")}.`)] : []),
    ...(b.types === undefined || (Array.isArray(b.types) && b.types.length > 0) ? [] : [error(`${at}.types`, `A list of damage types or groups, like ["slashing"], or leave it out.`)]),
    ...(b.sendsBack === undefined ? [] : sendsBack(game, `${at}.sendsBack`, b.sendsBack)),
  ];
}

const mark = (where: string, at: string, s: Obj, b: Obj, isSpell: boolean): Problem[] => [
  ...optionalFlag(`${at}.spells`, b.spells),
  ...(isSpell && s.concentration !== true ? [error(`${where}.concentration`, `A mark lasts while the hero keeps the spell up. Add concentration: true.`)] : []),
  ...(isSpell && b.dice === undefined ? [error(`${at}.dice`, `The dice each hit on the marked enemy does more, like "1d6".`)] : []),
];

function block(game: Obj, where: string, at: string, s: Obj, b: Obj): Problem[] {
  switch (kindOf(b)) {
    case "damage.use":
    case "damage.turnEnd":
      return damage(game, at, b);
    case "damage.hit":
      return hitDamage(game, at, b);
    case "damage.miss":
      return amount(game, at, b, "what a miss still does");
    case "heal.use":
    case "heal.kill":
      return heal(where, at, s, b);
    case "heal.hit":
      return drain(at, b);
    case "condition.use":
    case "condition.hit": {
      const own = b.to === "self" ? ["save", "dcStat", "maxTargets"].filter((field) => b[field] !== undefined) : [];
      return [
        ...namedCondition(game, `${at}.condition`, b.condition),
        ...(own.length > 0 ? [error(`${at}.${own[0] ?? ""}`, `It is for its user, who doesn't resist it. Remove ${own.map((field) => `"${field}"`).join(", ")}, or "to".`)] : [...optionalSave(game, at, b, true), ...reach(at, b)]),
      ];
    }
    case "mark.use":
      return mark(where, at, s, b, where.startsWith("spells."));
    case "armor.always":
      return ownArmor(at, b);
    case "armor.hurt":
      return [
        ...(whole(b.ac, 1) ? [] : [error(`${at}.ac`, `The armor it adds against a hit: a whole number, 1 or more. It is ${JSON.stringify(b.ac)}.`)]),
        ...(s.reaction === true ? [] : [error(`${where}.reaction`, `This "armor" is raised by itself against a hit. Add reaction: true.`)]),
      ];
    case "lessDamage.hurt":
      return lessDamage(game, where, at, s, b);
    case "roll.use":
      return [...oneOf(at, b, { dice: "a die for the next d20 that fails", gives: `"advantage" on the next attack` }), ...gives(at, b, "advantage"), ...byLevels(game, `${at}.byLevel`, b.byLevel, "the dice")];
    case "roll.always":
      return [
        ...oneOf(at, b, { critFrom: "the lowest d20 that is a critical hit", atLeast: "what a lower d20 counts as in checks", gives: `"advantage", with if: "pack"` }),
        ...onD20(`${at}.critFrom`, b.critFrom, "The lowest d20 that is a critical hit"),
        ...onD20(`${at}.atLeast`, b.atLeast, "What a lower d20 counts as"),
        ...gives(at, b, "advantage"),
        ...(b.gives !== undefined && b.if !== "pack" ? [error(`${at}.if`, `Advantage on every attack needs a reason. Add if: "pack" (another enemy stands and can act).`)] : []),
      ];
    case "roll.hurt":
      return [
        ...oneOf(at, b, { dice: "dice that come off the attack roll", gives: `"disadvantage" on its other attacks this turn` }),
        ...gives(at, b, "disadvantage"),
        ...byLevels(game, `${at}.byLevel`, b.byLevel, "the dice"),
        ...(b.dice === undefined ? [] : reacts(where, s)),
      ];
    case "moreAttacks.use": {
      const alone = ["byLevel", "damageType"].filter((field) => b[field] !== undefined && b.damage === undefined);
      return [
        ...(whole(b.count, 1) ? [] : [error(`${at}.count`, "How many more attacks: a whole number, 1 or more.")]),
        ...alone.map((field) => error(`${at}.${field}`, `"${field}" goes with "damage", the dice of the unarmed strikes. Add "damage", or remove it.`)),
        ...byLevels(game, `${at}.byLevel`, b.byLevel, "the dice"),
      ];
    }
    case "moreAttacks.always":
      return whole(b.perAction, 1) ? [] : [error(`${at}.perAction`, `How many attacks each attack action has: a whole number, like 2. It is ${JSON.stringify(b.perAction)}.`)];
    case "moreActions.use":
      return [
        ...oneOf(at, b, { count: "how many more actions", spell: `"bonus": the next spell takes the bonus action` }),
        ...optionalWhole(`${at}.count`, b.count, 1, "How many more actions"),
        ...(b.spell === undefined || b.spell === "bonus" ? [] : [error(`${at}.spell`, `This is "bonus": the next spell takes the bonus action. It is ${JSON.stringify(b.spell)}.`)]),
      ];
    case "shapeshift.use":
      return [
        ...(formsOf(b).length === 0 ? [error(`${at}.forms`, `The beasts the hero takes, by the level they come at: { "2": "<enemy id>" }.`)] : byLevels(game, `${at}.forms`, b.forms, "the enemy ids")),
        ...optionalWhole(`${at}.perLevel`, b.perLevel, 0, "Temporary HP for each level"),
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
