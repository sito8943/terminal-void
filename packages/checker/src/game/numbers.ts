// Dice and shares that make sense.

import { isObj, num, obj, rowsOf, str, type Obj } from "../data";
import { error, suggestion, warning } from "../report";
import type { Problem } from "../types";
import { DEFENSES, RACE_BONUSES } from "./constants";
import { attacksOf, extraPartsOf } from "./attacks";
import { blocksOf, dropsOf, givesOf, mechanicsOf, rewardsOf } from "./utils";
import type { Reference } from "./types";

const whole = (v: unknown, from: number): boolean => Number.isInteger(v) && (v as number) >= from;

/** The blocks that can't go without their `dice`; a heal can. */
const NEEDS_DICE: ReadonlySet<unknown> = new Set(["damage", "extraDamage", "cutRoll", "inspire", "reduceHit"]);

/** What a block of a skill rolls, by level too. */
const blockDice = (where: string, b: Obj, i: number): { where: string; dice: unknown }[] => [
  ...(NEEDS_DICE.has(b.do) || (b.do === "heal" && b.dice !== undefined) ? [{ where, dice: b.dice }] : []),
  ...(b.do === "moreAttacks" && b.damage !== undefined ? [{ where: `${where}[${i}].damage`, dice: b.damage }] : []),
  ...(b.sendsBack === undefined ? [] : [{ where: `${where}[${i}].sendsBack.dice`, dice: obj(b.sendsBack).dice }, ...Object.entries(obj(obj(b.sendsBack).byLevel)).map(([level, dice]) => ({ where: `${where}[${i}].sendsBack.byLevel.${level}`, dice }))]),
  ...Object.entries(obj(b.byLevel)).map(([level, dice]) => ({ where: `${where}[${i}].byLevel.${level}`, dice })),
];

/** Every place that rolls dice. */
const diceOf = (game: Obj): { where: string; dice: unknown }[] => [
  ...rowsOf(game.items).filter(([, i]) => i.type === "weapon" || i.type === "throwable").map(([k, w]) => ({ where: `items.${k}.damage`, dice: w.damage })),
  ...rowsOf(game.items).flatMap(([k, i]) => Object.entries(obj(i.effect)).map(([what, dice]) => ({ where: `items.${k}.effect.${what}`, dice }))),
  ...attacksOf(game).map(({ where, attack }) => ({ where: `${where}.damage`, dice: attack.damage })),
  ...extraPartsOf(game).map(({ where, part }) => ({ where: `${where}.damage`, dice: part.damage })),
  ...rowsOf(game.spells).flatMap(([k, s]) => (s.power === undefined ? [] : [{ where: `spells.${k}.power`, dice: s.power }])),
  ...rowsOf(game.spells).flatMap(([k, s]) => (s.heals === undefined ? [] : [{ where: `spells.${k}.heals`, dice: s.heals }])),
  ...rowsOf(game.spells).flatMap(([k, s]) => (s.marks === undefined ? [] : [{ where: `spells.${k}.marks.dice`, dice: obj(s.marks).dice }])),
  ...rowsOf(game.skills).flatMap(([k, s]) => blocksOf(s).flatMap((b, i) => blockDice(`skills.${k}.effects`, b, i))),
  ...rowsOf(game.features).flatMap(([k, f]) => rewardsOf(f).filter((r) => r.do === "loot").map((r) => ({ where: `features.${k}.rewards`, dice: r.gold }))),
  ...rowsOf(game.npcs).flatMap(([k, n]) => givesOf(n).filter((r) => r.do === "loot").map((r) => ({ where: `npcs.${k}.gives`, dice: r.gold }))),
  { where: "rules.treasureDice", dice: obj(game.rules).treasureDice },
  ...rowsOf(game.conditions).flatMap(([k, c]) => (obj(c.hurts).dice === undefined ? [] : [{ where: `conditions.${k}.hurts.dice`, dice: obj(c.hurts).dice }])),
];

/** Dice written as their number of faces. */
const facesOf = (game: Obj): Reference[] => [
  ...rowsOf(game.classes).map(([k, c]) => ({ where: `classes.${k}.hitDie`, id: c.hitDie })),
  ...rowsOf(game.features).flatMap(([k, f]) => [
    ...(f.hurt === undefined ? [] : [{ where: `features.${k}.hurt.sides`, id: obj(f.hurt).sides }]),
    ...rewardsOf(f).filter((r) => r.do === "mana").map((r) => ({ where: `features.${k}.rewards`, id: r.sides })),
  ]),
  ...rowsOf(game.npcs).flatMap(([k, n]) => givesOf(n).filter((r) => r.do === "mana").map((r) => ({ where: `npcs.${k}.gives`, id: r.sides }))),
  { where: "rules.restManaSides", id: obj(game.rules).restManaSides },
];

/** Parts of a whole: 0.5 is half. */
const sharesOf = (game: Obj): Reference[] => {
  const rules = obj(game.rules);
  return [
    ...(["xpShare", "sellShare", "defeatGoldLoss"] as const).map((name) => ({ where: `rules.${name}`, id: rules[name] })),
    ...rowsOf(game.skills).flatMap(([k, s]) => blocksOf(s).filter((b) => b.do === "softenHit").map((b) => ({ where: `skills.${k}.effects`, id: b.takes }))),
    ...rowsOf(game.spells).flatMap(([k, s]) => (s.drain === undefined ? [] : [{ where: `spells.${k}.drain`, id: s.drain }])),
    ...rowsOf(game.features).flatMap(([k, f]) => rewardsOf(f).filter((r) => r.do === "xp").map((r) => ({ where: `features.${k}.rewards`, id: r.share }))),
    ...rowsOf(game.npcs).flatMap(([k, n]) => givesOf(n).filter((r) => r.do === "xp").map((r) => ({ where: `npcs.${k}.gives`, id: r.share }))),
    ...rowsOf(game.rooms).flatMap(([k, r]) => (isObj(r.spar) && r.spar.xpShare !== undefined ? [{ where: `rooms.${k}.spar.xpShare`, id: r.spar.xpShare }] : [])),
    ...rowsOf(game.enemies).flatMap(([k, e]) =>
      mechanicsOf(e).flatMap(([i, m]) => (isObj(m.when) && m.when.hpBelow !== undefined ? [{ where: `enemies.${k}.mechanics[${i}].when.hpBelow`, id: m.when.hpBelow }] : [])),
    ),
    ...rowsOf(game.skills).flatMap(([k, s]) => (s.below === undefined ? [] : [{ where: `skills.${k}.below`, id: s.below }])),
    ...rowsOf(game.enemies).flatMap(([k, e]) => dropsOf(e).map((drop, i) => ({ where: `enemies.${k}.drops[${i}].chance`, id: drop.chance }))),
  ];
};

/** Several d20 to choose from, or a fixed number. */
function advantage(game: Obj): Problem[] {
  const rule = obj(game.rules).advantage;
  if (rule === undefined) return [];
  const { dice, bonus } = obj(rule);
  const fine = dice === undefined ? whole(bonus, 1) && (bonus as number) <= 20 : bonus === undefined && whole(dice, 2) && (dice as number) <= 10;
  return fine ? [] : [error("rules.advantage", `This is { "dice": 2 }, how many d20 to keep the best or the worst of (from 2 to 10), or { "bonus": 5 }, what is added or taken away (from 1 to 20). Not both.`)];
}

/** A subrace's `of`: a race of the game, other than itself, that is not a subrace too (one level). Whether it is there at all, references say. */
function subraceOf(game: Obj, id: string, of: unknown, where: string): Problem[] {
  const parent = obj(obj(game.races)[str(of) ?? ""]);
  if (of === id) return [error(where, "A race can't be a subrace of itself.")];
  return parent.of === undefined ? [] : [error(where, `${String(of)} is a subrace already: a subrace's race has none above it.`)];
}

/** A share of its MP (or HP) back each turn: above 0, up to 1. */
const regenShare = (value: unknown, where: string, what = "MP"): Problem[] => {
  const share = num(value);
  return value === undefined || (share !== undefined && share > 0 && share <= 1) ? [] : [error(where, `The share of its ${what} it gets back each turn: above 0, up to 1 (0.05 is 5%). It is ${String(value)}.`)];
};

/** Heroes can be of this race (missing: yes). */
const playable = (race: Obj): boolean => race.playable !== false;

export function numbers(game: Obj): Problem[] {
  const dice = diceOf(game).flatMap(({ where, dice: rolled }) => {
    const { count, sides, bonus } = obj(rolled);
    const fine = whole(count, 0) && whole(sides, (count as number) > 0 ? 1 : 0) && num(bonus) !== undefined;
    return fine ? [] : [error(where, "These dice can't be rolled. Use dice(count, sides, bonus) with whole numbers: count 0 or more, sides 1 or more.")];
  });
  const faces = facesOf(game).flatMap(({ where, id }) => (whole(id, 1) ? [] : [error(where, "A die needs 1 face or more (a whole number).")]));
  const shares = sharesOf(game).flatMap(({ where, id }) => {
    const share = num(id);
    return share !== undefined && share >= 0 && share <= 1 ? [] : [error(where, `This is a share, from 0 to 1 (0.5 is half). It is ${String(id)}.`)];
  });
  // Heroes of the default race: not one only enemies are, nor one with playable subraces (heroes are of one of those).
  const defaultRow = obj(obj(game.races)[str(game.defaultRace) ?? ""]);
  const parentDefault = rowsOf(game.races).some(([, race]) => race.of === game.defaultRace && playable(race)) ? [error("defaultRace", `${String(game.defaultRace)} has playable subraces: heroes are of one of them. Choose a subrace, or a race without them.`)] : [];
  const unplayableDefault = defaultRow.playable === false ? [error("defaultRace", `${String(game.defaultRace)} is not playable: no hero can be of it. Choose a playable race.`)] : [];
  const noHeroRace = rowsOf(game.races).length > 0 && rowsOf(game.races).every(([, race]) => !playable(race)) ? [error("races", "No race is playable: heroes need one. Make one playable.")] : [];
  const races = [...parentDefault, ...unplayableDefault, ...noHeroRace, ...rowsOf(game.races).flatMap(([k, race]) =>
    // Its `stats` are checked with the stats.
    Object.entries(race).filter(([name]) => name !== "id" && name !== "stats" && !DEFENSES.includes(name)).flatMap(([name, value]) => {
      const where = `races.${k}.${name}`;
      // Nothing else heals a hero, so a race that healing never helps couldn't be played.
      if (name === "healing") return (num(value) ?? 0) > 0 ? [] : [error(where, `This has to be a number above 0: 0.5 is half the healing. It is ${String(value)}.`)];
      if (name === "mpRegen") return (num(value) ?? -1) >= 0 ? [] : [error(where, `This has to be a number, 0 or more: 0.5 is half the MP got back, 0 none. It is ${String(value)}.`)];
      if (name === "regeneratesHp" || name === "regeneratesMp") return regenShare(value, where, name === "regeneratesHp" ? "HP" : "MP");
      if (name === "of") return subraceOf(game, k, value, where);
      if (name === "playable") return typeof value === "boolean" ? [] : [error(where, `This is true or false: false when no hero can be of this race. It is ${String(value)}.`)];
      if (name === "magicResistance") return typeof value === "boolean" ? [] : [error(where, `This is true or false: its heroes save against spells with advantage. It is ${String(value)}.`)];
      // Checked with the conditions, and with the items.
      if (name === "conditionImmunities" || name === "startingItems" || name === "checks") return [];
      if (!RACE_BONUSES.includes(name)) return [error(where, `A race can't change "${name}". ${suggestion(name, [...RACE_BONUSES, ...DEFENSES, "healing", "mpRegen", "regeneratesHp", "regeneratesMp", "magicResistance", "playable", "conditionImmunities", "startingItems", "checks"])}`)];
      return Number.isInteger(value) ? [] : [error(where, "This bonus must be a whole number.")];
    }),
  )];
  const enemies = rowsOf(game.enemies).flatMap(([k, e]) => [
    ...([["mp", 0], ["spellDc", 0]] as const).flatMap(([name, from]) =>
      e[name] === undefined || whole(e[name], from) ? [] : [error(`enemies.${k}.${name}`, `This has to be a whole number, ${from} or more. It is ${String(e[name])}.`)],
    ),
    ...regenShare(e.regeneratesMp, `enemies.${k}.regeneratesMp`),
    ...(e.regeneratesMp !== undefined && e.mp === undefined ? [warning(`enemies.${k}.regeneratesMp`, `It has no MP to get back. Give it "mp", or remove "regeneratesMp".`)] : []),
    // Its caster level comes from its CR now, as in the 2024 Monster Manual.
    ...(e.level === undefined ? [] : [warning(`enemies.${k}.level`, `An enemy has no level any more: it casts at its challenge rating, which comes from its xpReward (1 below CR 1). Remove "level".`)]),
  ]);
  const typeMp = rowsOf(game.enemyTypes).flatMap(([k, t]) => regenShare(t.regeneratesMp, `enemyTypes.${k}.regeneratesMp`));
  const hpCosts = (["skills", "spells"] as const).flatMap((table) =>
    rowsOf(game[table]).flatMap(([k, row]) => (row.hp === undefined || whole(row.hp, 1) ? [] : [error(`${table}.${k}.hp`, `What it costs in HP has to be a whole number, 1 or more. It is ${String(row.hp)}.`)])),
  );
  return [...advantage(game), ...enemies, ...typeMp, ...races, ...dice, ...faces, ...shares, ...hpCosts];
}
