import { PASSIVE } from "@terminal-void/engine";
import { list, num, rowsOf, str, type Obj } from "../data";
import { error, suggestion, warning } from "../report";
import type { Problem } from "../types";
import { ENEMY_SKILL_BLOCKS, ENEMY_SKILL_COSTS, REWARDS, SAVE_ROLLS, SKILL_BLOCKS, SPELL_ROLLS } from "./constants";
import { blocksOf, maxLevelOf, rewardsOf } from "./utils";

const PASSIVE_BLOCKS: ReadonlySet<unknown> = PASSIVE;

const unknown = (where: string, what: string, value: unknown, known: readonly string[]): Problem[] => {
  const name = str(value) ?? "";
  return known.includes(name) ? [] : [error(where, `There is no ${what} "${name}". ${suggestion(name, known)}`)];
};

function skill(key: string, s: Obj): Problem[] {
  const where = `skills.${key}`;
  const blocks = blocksOf(s);
  const out = blocks.flatMap((b, i) => unknown(`${where}.effects[${i}].do`, "block", b.do, SKILL_BLOCKS));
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
  return out;
}

function enemySkill(key: string, s: Obj): Problem[] {
  const where = `enemySkills.${key}`;
  const blocks = blocksOf(s);
  const out = [...unknown(`${where}.cost`, "cost", s.cost, ENEMY_SKILL_COSTS), ...blocks.flatMap((b, i) => unknown(`${where}.effects[${i}].do`, "block", b.do, ENEMY_SKILL_BLOCKS))];
  if (blocks.length === 0) out.push(error(`${where}.effects`, `It does nothing. Add a block, like "summon".`));
  if (s.uses !== undefined && !(Number.isInteger(s.uses) && Number(s.uses) > 0)) out.push(error(`${where}.uses`, "It has to be a whole number, 1 or more. Without a limit, leave it out."));
  const calls = blocks.filter((b) => b.do === "summon");
  if (calls.some((b) => list(b.enemies).length === 0)) out.push(error(`${where}.effects`, `It calls nobody. Add enemy ids to "enemies".`));
  if (calls.length > 0 && s.uses === undefined) out.push(warning(`${where}.uses`, "It calls others on every turn, so the battle may never end. Say how many times it can."));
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

/** Skills, spells and room rewards do something, and can be learned. */
export function moves(game: Obj): Problem[] {
  const maxLevel = maxLevelOf(game);
  const late = (["spells", "skills"] as const).flatMap((table) =>
    rowsOf(game[table]).flatMap(([key, row]) =>
      maxLevel !== undefined && (num(row.level) ?? 0) > maxLevel
        ? [warning(`${table}.${key}.level`, `Nobody learns it: its level is ${String(row.level)} and maxLevel is ${maxLevel}. Lower the level.`)]
        : [],
    ),
  );
  return [
    ...rowsOf(game.skills).flatMap(([key, row]) => skill(key, row)),
    ...rowsOf(game.enemySkills).flatMap(([key, row]) => enemySkill(key, row)),
    ...rowsOf(game.spells).flatMap(([key, row]) => spell(key, row)),
    ...rowsOf(game.features).flatMap(([key, f]) => rewardsOf(f).flatMap((r, i) => unknown(`features.${key}.rewards[${i}].do`, "reward", r.do, REWARDS))),
    ...late,
  ];
}
