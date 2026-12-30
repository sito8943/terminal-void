import { EFFECTS, PASSIVE, type SkillEffectKind } from "@terminal-void/engine";
import { isObj, list, num, rowsOf, str, type Obj } from "../data";
import { error, suggestion, warning } from "../report";
import type { Problem } from "../types";
import { ENEMY_BLOCKS, REWARDS, SKILL_BLOCKS, SKILL_COSTS, SPELL_ROLLS } from "./constants";
import { blocks as blockRules, uses as usesRules } from "./blocks";
import { namedCondition } from "./conditions";
import { concentrationRule, heroesOnly, spellFields } from "./spellFields";
import { blocksOf, givesOf, learnersOf, maxLevelOf, mechanicsOf, rewardsOf, savesOf } from "./utils";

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

function skill(game: Obj, key: string, s: Obj, enemyHas: boolean): Problem[] {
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
  if (s.target !== undefined) {
    out.push(error(`${where}.target`, `Each effect says who it is for now. Remove this, and where it isn't clear, write "to" in the effect: "ally" (its user, for now), "enemy" or "enemies".`));
  }
  blocks.forEach((b, i) => {
    const can: readonly string[] = SKILL_BLOCKS.includes(str(b.do) ?? "") ? EFFECTS[b.do as SkillEffectKind].to : [];
    if (b.to === undefined || can.length === 0 || can.includes(str(b.to) ?? "")) return;
    out.push(error(`${where}.effects[${i}].to`, `"${str(b.do) ?? ""}" can't be for ${JSON.stringify(b.to)}. Use: ${can.join(", ")}.`));
  });
  blocks.forEach((b, i) => {
    if (b.do !== "shove") return;
    const at = `${where}.effects[${i}]`;
    out.push(...namedCondition(game, `${at}.condition`, b.condition));
    const saves = list(b.saves);
    if (saves.length === 0 || saves.some((save) => !savesOf(game).includes(str(save) ?? ""))) out.push(error(`${at}.saves`, `The saves the enemy picks the best of: ids like ["str", "dex"]. Use: ${savesOf(game).join(", ")}.`));
    if (str(b.stat) === undefined) out.push(error(`${at}.stat`, `The stat of the DC (8 + its modifier + proficiency): an id like "str".`));
  });
  blocks.forEach((b, i) => {
    const at = `${where}.effects[${i}]`;
    if (b.do === "moreAttacks" && !(Number.isInteger(b.count) && Number(b.count) > 0)) out.push(error(`${at}.count`, "How many more attacks: a whole number, 1 or more."));
    if (b.do === "missDamage" && str(b.stat) === undefined) out.push(error(`${at}.stat`, `The stat whose modifier a miss still does: an id like "str".`));
    if (b.do === "gainCondition") out.push(...namedCondition(game, `${at}.condition`, b.condition));
    if (b.do === "extraDamage" && b.while !== undefined) out.push(...namedCondition(game, `${at}.while`, b.while));
  });
  out.push(...blockRules(game, where, s));
  out.push(...learners(where, s));
  out.push(...usesRules(game, key, s));
  const calls = blocks.filter((b) => b.do === "summon");
  if (calls.some((b) => list(b.enemies).length === 0)) out.push(error(`${where}.effects`, `It calls nobody. Add enemy ids to "enemies".`));
  if (calls.length > 0 && s.uses === undefined && s.sharesUses === undefined) out.push(warning(`${where}.uses`, "It calls others on every turn, so the battle may never end. Say how many times it can."));
  if (blocks.some((b) => b.do === "packTactics") && learnersOf(s).length > 0) out.push(error(`${where}.effects`, `"packTactics" is for enemies: the hero has no pack. Remove the "classes", or the block.`));
  if (calls.length > 0 && learnersOf(s).length > 0) out.push(error(`${where}.effects`, `Only enemies can call others. Remove the "classes", or the "summon" block.`));
  if (enemyHas) {
    out.push(...blocks.flatMap((b, i) => {
      const cant = enemyCant(b);
      return cant === null ? [] : [error(`${where}.effects[${i}]`, `An enemy lists it, but enemies can't use ${cant} yet. Take it off the enemy, or use another block.`)];
    }));
    if (s.cost === "reaction") out.push(error(`${where}.cost`, `An enemy lists it, but enemies have no reactions yet. Use another cost, or take it off the enemy.`));
  }
  return out;
}

/** "classes" maps class ids to the level each learns it at; the old "class" and "level" are gone. */
function learners(where: string, s: Obj): Problem[] {
  const out: Problem[] = [];
  if (s.class !== undefined || s.level !== undefined) out.push(error(`${where}.class`, `"class" and "level" are now one field: "classes": { "<class id>": <level> }, one entry per class that learns it.`));
  if (s.classes !== undefined && !isObj(s.classes)) out.push(error(`${where}.classes`, `Write it as { "<class id>": <level> }, like { "warrior": 1, "hunter": 3 }.`));
  for (const [cls, level] of learnersOf(s)) {
    if (!(Number.isInteger(level) && Number(level) >= 1)) out.push(error(`${where}.classes.${cls}`, `The hero level at which this class learns it: a whole number, 1 or more.`));
  }
  return out;
}

function spell(game: Obj, key: string, s: Obj, saves: readonly string[]): Problem[] {
  const where = `spells.${key}`;
  const out = unknown(`${where}.roll`, "roll", s.roll, [...SPELL_ROLLS, ...saves]);
  // "status": "asleep" is the old way to write "condition": "asleep".
  if (s.status !== undefined) {
    out.push(
      s.status === "asleep"
        ? warning(`${where}.status`, `"status" is the old name of "condition". Write "condition": "asleep" instead.`)
        : error(`${where}.status`, `"status" is the old name of "condition", and it was only ever "asleep". Write "condition": "<a condition id>" instead.`),
    );
    if (s.condition !== undefined) out.push(error(`${where}.status`, `It has both "status" and "condition". Keep "condition".`));
  }
  const condition = s.condition ?? (s.status === "asleep" ? "asleep" : undefined);
  if (s.condition !== undefined) out.push(...namedCondition(game, `${where}.condition`, s.condition));
  else if (condition !== undefined) out.push(...namedCondition(game, `${where}.status`, condition));
  // A hit that does damage can leave one too, with no save.
  if (condition !== undefined && !saves.includes(str(s.roll) ?? "") && !(s.roll === "attack" && s.power !== undefined)) {
    out.push(error(`${where}.roll`, `A spell with a "condition" needs a save. Set roll to one of: ${saves.join(", ")}; or "attack" with "power".`));
  }
  if (s.shield !== undefined && !s.reaction) out.push(error(`${where}.reaction`, `A "shield" spell is raised by itself. Add reaction: true.`));
  if (s.reaction === true && s.power !== undefined) {
    if (s.shield !== undefined) out.push(error(`${where}.shield`, `A reaction spell is raised with "shield" or answers a hit with "power". Keep one of the two.`));
    else if (s.target !== "enemy") out.push(error(`${where}.target`, `It answers the enemy that hurt the hero. Set target: "enemy".`));
  }
  const useful = s.reaction ? s.shield !== undefined || s.power !== undefined : s.power !== undefined || condition !== undefined || s.summon !== undefined || s.heals !== undefined || s.marks !== undefined;
  if (!useful) {
    const fix = s.reaction ? `A reaction spell works with "shield" (armor against a hit) or "power" (damage to who hurt the hero).` : `Add "power" (damage), "heals" or "condition".`;
    out.push(error(where, `This spell does nothing. ${fix}`));
  }
  if (s.heals !== undefined) {
    const others = ["power", "condition", "status", "drain", "summon", "marks"].filter((field) => s[field] !== undefined);
    if (others.length > 0) out.push(error(`${where}.heals`, `A spell that heals does nothing else. Remove ${others.map((field) => `"${field}"`).join(", ")}, or "heals".`));
    if (s.target !== "self") out.push(error(`${where}.target`, `A spell that heals is cast on its caster. Set target: "self".`));
  }
  if (s.bonusAction === true && s.reaction === true) out.push(error(`${where}.bonusAction`, `A reaction takes no bonus action. Keep one of the two.`));
  out.push(...spellFields(where, s, saves));
  out.push(...learners(where, s));
  if (s.summon !== undefined) {
    if (list(s.summon).length === 0) out.push(error(`${where}.summon`, `It calls nobody. Add enemy ids to "summon".`));
    if (learnersOf(s).length > 0) out.push(error(`${where}.summon`, `Only enemies can call others. Remove the "classes", or the "summon".`));
    if (s.target !== "self") out.push(error(`${where}.target`, `A spell that calls others is cast on its caster. Set target: "self".`));
  }
  return out;
}

/** What an enemy needs to cast the spells it lists. */
function enemySpells(game: Obj): Problem[] {
  const table = Object.fromEntries(rowsOf(game.spells));
  return rowsOf(game.enemies).flatMap(([key, e]) => {
    const own = list(e.spells).flatMap((id) => (typeof id === "string" && table[id] !== undefined ? [[id, table[id]] as const] : []));
    const cant = own.filter(([, s]) => s.reaction === true || s.target === "self");
    const heroes = own.filter(([, s]) => heroesOnly(s)).map(([id]) => error(`enemies.${key}.spells`, `An enemy lists "${id}", but only heroes cast spells with "marks" or "afterHit". Take it off the enemy.`));
    const out = cant.map(([id, s]) =>
      error(
        `enemies.${key}.spells`,
        s.summon === undefined
          ? `An enemy lists "${id}", but enemies can't cast reactions or spells on themselves yet. Take it off the enemy.`
          : `An enemy lists "${id}", but a spell that calls others is only cast from a mechanic. Move it to the "mechanics" of the enemy.`,
      ),
    );
    const costly = own.filter(([id, s]) => !cant.some(([c]) => c === id) && (num(s.cost) ?? 0) > 0);
    if (costly.length > 0 && (num(e.mp) ?? 0) <= 0) {
      out.push(warning(`enemies.${key}.mp`, `It never has the MP for ${costly.map(([id]) => `"${id}"`).join(", ")}. Give it "mp", or lower the cost of the spell.`));
    }
    return [...out, ...heroes];
  });
}

const MECHANIC_FIELDS = ["when", "cast", "use", "uses", "cost", "pays"];
/**
 * The conditions of a mechanic, each with what its value has to be (`hpBelow` is a share, checked with the numbers).
 * To add one: a line here, in the engine's `MechanicCondition` and `holds`.
 */
const CONDITIONS: Readonly<Record<string, { holds: (v: unknown) => boolean; needs: string } | undefined>> = {
  hpBelow: undefined,
  fromRound: { holds: (v) => Number.isInteger(v) && Number(v) >= 1, needs: "It has to be a whole number, 1 or more (the first round is 1)." },
  alone: { holds: (v) => typeof v === "boolean", needs: "It has to be true or false." },
  mpAtLeast: { holds: (v) => Number.isInteger(v) && Number(v) >= 0, needs: "It has to be a whole number, 0 or more." },
};
const CONDITION_NAMES = Object.keys(CONDITIONS);
const MECHANIC_COSTS = ["free", "bonus", "action"];

/** What each mechanic of an enemy needs: a condition and one thing to trigger. References and shares are checked with the others. */
function mechanics(game: Obj): Problem[] {
  const spells = Object.fromEntries(rowsOf(game.spells));
  return rowsOf(game.enemies).flatMap(([key, e]) => {
    const where = `enemies.${key}.mechanics`;
    if (e.mechanics === undefined) return [];
    if (!Array.isArray(e.mechanics)) return [error(where, `This is a list of mechanics, like [{ "when": { "hpBelow": 0.5 }, "cast": "<spell id>" }].`)];
    return list(e.mechanics).flatMap((m, i) => {
      const at = `${where}[${i}]`;
      if (!isObj(m)) return [error(at, `A mechanic is an object, like { "when": { "hpBelow": 0.5 }, "cast": "<spell id>" }.`)];
      const out = Object.keys(m).filter((name) => !MECHANIC_FIELDS.includes(name)).map((name) => error(`${at}.${name}`, `A mechanic has no "${name}". ${suggestion(name, MECHANIC_FIELDS)}`));
      if (!isObj(m.when)) out.push(error(`${at}.when`, `This needs the condition, like { "hpBelow": 0.5 }. Use ${CONDITION_NAMES.join(", ")}.`));
      else {
        const when = m.when;
        out.push(...Object.keys(when).filter((name) => !CONDITION_NAMES.includes(name)).map((name) => error(`${at}.when.${name}`, `There is no condition "${name}". ${suggestion(name, CONDITION_NAMES)}`)));
        for (const [name, rule] of Object.entries(CONDITIONS)) {
          if (rule !== undefined && when[name] !== undefined && !rule.holds(when[name])) out.push(error(`${at}.when.${name}`, rule.needs));
        }
        if (Object.keys(when).length === 0) out.push(warning(`${at}.when`, "It has no condition, so it fires on every turn. Add one, like hpBelow."));
      }
      if ((m.cast === undefined) === (m.use === undefined)) out.push(error(at, `A mechanic needs one of "cast" (a spell) or "use" (a skill), not both and not none.`));
      if (m.uses !== undefined && !(Number.isInteger(m.uses) && Number(m.uses) > 0)) out.push(error(`${at}.uses`, "It has to be a whole number, 1 or more. Without it, the mechanic fires once."));
      if (m.cost !== undefined) out.push(...unknown(`${at}.cost`, "cost", m.cost, MECHANIC_COSTS));
      if (m.pays !== undefined && typeof m.pays !== "boolean") out.push(error(`${at}.pays`, "It has to be true or false."));
      if (m.pays === true && m.cost !== undefined) out.push(warning(`${at}.cost`, `It has "pays": true, so "cost" is ignored: the spell or skill takes what it takes. Remove "cost".`));
      const spellId = str(m.cast);
      const cast = spellId === undefined ? undefined : spells[spellId];
      if (cast !== undefined && (cast.reaction === true || (cast.target === "self" && cast.summon === undefined))) {
        out.push(error(`${at}.cast`, `Enemies can't cast reactions or spells on themselves yet, only spells that call others. Use another spell.`));
      }
      if (cast !== undefined && heroesOnly(cast)) out.push(error(`${at}.cast`, `Only heroes cast spells with "marks" or "afterHit". Use another spell.`));
      const mp = num(e.mp) ?? 0;
      if (m.pays === true && cast !== undefined && (num(cast.cost) ?? 0) > mp) {
        out.push(warning(`${at}.pays`, `It pays for "${spellId ?? ""}" but never has the MP for it. Give the enemy "mp", or lower the cost of the spell.`));
      }
      return out;
    });
  });
}

/** Skills, spells and room rewards do something, and can be learned. */
export function moves(game: Obj): Problem[] {
  const maxLevel = maxLevelOf(game);
  const enemyKnows = new Set(rowsOf(game.enemies).flatMap(([, e]) => [...list(e.skills), ...mechanicsOf(e).map(([, m]) => m.use)]));
  const late = (["spells", "skills"] as const).flatMap((table) =>
    rowsOf(game[table]).flatMap(([key, row]) =>
      learnersOf(row).flatMap(([cls, level]) =>
        maxLevel !== undefined && (num(level) ?? 0) > maxLevel
          ? [warning(`${table}.${key}.classes.${cls}`, `This class never learns it: the level is ${String(level)} and maxLevel is ${maxLevel}. Lower the level.`)]
          : [],
      ),
    ),
  );
  return [
    ...rowsOf(game.skills).flatMap(([key, row]) => skill(game, key, row, enemyKnows.has(key))),
    ...rowsOf(game.spells).flatMap(([key, row]) => spell(game, key, row, savesOf(game))),
    ...rowsOf(game.features).flatMap(([key, f]) => rewardsOf(f).flatMap((r, i) => unknown(`features.${key}.rewards[${i}].do`, "reward", r.do, REWARDS))),
    ...rowsOf(game.npcs).flatMap(([key, n]) => givesOf(n).flatMap((r, i) => unknown(`npcs.${key}.gives[${i}].do`, "reward", r.do, REWARDS))),
    ...enemySpells(game),
    ...mechanics(game),
    ...concentrationRule(game),
    ...late,
  ];
}
