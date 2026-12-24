import { PASSIVE } from "@terminal-void/engine";
import { list, num, rowsOf, str, type Obj } from "../data";
import { error, suggestion, warning } from "../report";
import type { Problem } from "../types";
import { ENEMY_BLOCKS, REWARDS, SAVE_ROLLS, SKILL_BLOCKS, SKILL_COSTS, SPELL_ROLLS } from "./constants";
import { blocksOf, maxLevelOf, rewardsOf } from "./utils";

const PASSIVE_BLOCKS: ReadonlySet<unknown> = PASSIVE;

const unknown = (where: string, what: string, value: unknown, known: readonly string[]): Problem[] => {
  const name = str(value) ?? "";
  return known.includes(name) ? [] : [error(where, `There is no ${what} "${name}". ${suggestion(name, known)}`)];
};

/** Why an enemy can't use a block yet, or null if it can. */
const enemyCant = (b: Obj): string | null =>
  !ENEMY_BLOCKS.includes(str(b.do) ?? "") || (b.do === "extraDamage" && b.when !== "wounded")
    ? `"${str(b.do) ?? ""}"${b.do === "extraDamage" ? ` with when "${String(b.when)}"` : ""}`
    : null;

function skill(key: string, s: Obj, enemyHas: boolean): Problem[] {
  const where = `skills.${key}`;
  const blocks = blocksOf(s);
  const out = unknown(`${where}.cost`, "cost", s.cost, SKILL_COSTS);
  out.push(...blocks.flatMap((b, i) => unknown(`${where}.effects[${i}].do`, "block", b.do, SKILL_BLOCKS)));
  const byItself = s.cost === "passive" || s.cost === "reaction";
  if (byItself && !blocks.some((b) => PASSIVE_BLOCKS.has(b.do))) {
    out.push(error(`${where}.effects`, `It works by itself (cost "${String(s.cost)}") but has no passive block, so it never does anything. Add one, or change the cost to "bonus" or "free".`));
  }
  if (!byItself && !blocks.some((b) => !PASSIVE_BLOCKS.has(b.do))) {
    out.push(error(`${where}.effects`, `The player uses it, but it has no block to use. Add one (like "heal" or "aim"), or change the cost to "passive".`));
  }
  if (blocks.some((b) => b.do === "markEnemy") && s.target !== "enemy") {
    out.push(error(`${where}.target`, `"markEnemy" needs an enemy to mark. Set target: "enemy".`));
  }
  if (s.class !== undefined && num(s.level) === undefined) {
    out.push(error(`${where}.level`, `A class learns it, so it needs a level. Add "level": 1 or more, or remove the "class" to make it an enemy's.`));
  }
  if (s.uses !== undefined && !(Number.isInteger(s.uses) && Number(s.uses) > 0)) out.push(error(`${where}.uses`, "It has to be a whole number, 1 or more. Without a limit, leave it out."));
  const calls = blocks.filter((b) => b.do === "summon");
  if (calls.some((b) => list(b.enemies).length === 0)) out.push(error(`${where}.effects`, `It calls nobody. Add enemy ids to "enemies".`));
  if (calls.length > 0 && s.uses === undefined) out.push(warning(`${where}.uses`, "It calls others on every turn, so the battle may never end. Say how many times it can."));
  if (calls.length > 0 && s.class !== undefined) out.push(error(`${where}.effects`, `Only enemies can call others. Remove the "class", or the "summon" block.`));
  if (enemyHas) {
    out.push(...blocks.flatMap((b, i) => {
      const cant = enemyCant(b);
      return cant === null ? [] : [error(`${where}.effects[${i}]`, `An enemy lists it, but enemies can't use ${cant} yet. Take it off the enemy, or use another block.`)];
    }));
    if (s.cost === "reaction") out.push(error(`${where}.cost`, `An enemy lists it, but enemies have no reactions yet. Use another cost, or take it off the enemy.`));
  }
  return out;
}

function spell(key: string, s: Obj): Problem[] {
  const where = `spells.${key}`;
  const out = unknown(`${where}.roll`, "roll", s.roll, SPELL_ROLLS);
  if (s.status !== undefined && !SAVE_ROLLS.includes(str(s.roll) ?? "")) {
    out.push(error(`${where}.roll`, `A spell with "status" needs a save. Set roll to "dex", "con" or "wis".`));
  }
  if (s.shield !== undefined && !s.reaction) out.push(error(`${where}.reaction`, `A "shield" spell is raised by itself. Add reaction: true.`));
  const useful = s.reaction ? s.shield !== undefined : s.power !== undefined || s.status !== undefined;
  if (!useful) {
    const fix = s.reaction ? `A reaction spell only works with "shield".` : `Add "power" (damage) or "status".`;
    out.push(error(where, `This spell does nothing. ${fix}`));
  }
  return out;
}

/** What an enemy needs to cast the spells it lists. */
function enemySpells(game: Obj): Problem[] {
  const table = Object.fromEntries(rowsOf(game.spells));
  return rowsOf(game.enemies).flatMap(([key, e]) => {
    const own = list(e.spells).flatMap((id) => (typeof id === "string" && table[id] !== undefined ? [[id, table[id]] as const] : []));
    const cant = own.filter(([, s]) => s.reaction === true || s.target === "self");
    const out = cant.map(([id]) => error(`enemies.${key}.spells`, `An enemy lists "${id}", but enemies can't cast reactions or spells on themselves yet. Take it off the enemy.`));
    const costly = own.filter(([id, s]) => !cant.some(([c]) => c === id) && (num(s.cost) ?? 0) > 0);
    if (costly.length > 0 && (num(e.mp) ?? 0) <= 0) {
      out.push(warning(`enemies.${key}.mp`, `It never has the MP for ${costly.map(([id]) => `"${id}"`).join(", ")}. Give it "mp", or lower the cost of the spell.`));
    }
    return out;
  });
}

/** Skills, spells and room rewards do something, and can be learned. */
export function moves(game: Obj): Problem[] {
  const maxLevel = maxLevelOf(game);
  const enemyKnows = new Set(rowsOf(game.enemies).flatMap(([, e]) => list(e.skills)));
  const late = (["spells", "skills"] as const).flatMap((table) =>
    rowsOf(game[table]).flatMap(([key, row]) =>
      maxLevel !== undefined && (table === "spells" || row.class !== undefined) && (num(row.level) ?? 0) > maxLevel
        ? [warning(`${table}.${key}.level`, `Nobody learns it: its level is ${String(row.level)} and maxLevel is ${maxLevel}. Lower the level.`)]
        : [],
    ),
  );
  return [
    ...rowsOf(game.skills).flatMap(([key, row]) => skill(key, row, enemyKnows.has(key))),
    ...rowsOf(game.spells).flatMap(([key, row]) => spell(key, row)),
    ...rowsOf(game.features).flatMap(([key, f]) => rewardsOf(f).flatMap((r, i) => unknown(`features.${key}.rewards[${i}].do`, "reward", r.do, REWARDS))),
    ...enemySpells(game),
    ...late,
  ];
}
