// Brings the skills and spells of an older game to how they are written now: a list of effects, of the 12 kinds there are.

import { DATA_FOLDER } from "./files";
import { isRecord, sameValue, setIn } from "./json";
import type { GameFolder } from "./types";

type Row = Record<string, unknown>;

/** Without the fields that say nothing. */
const said = (row: Row): Row => Object.fromEntries(Object.entries(row).filter(([, value]) => value !== undefined));

/** How each kind of effect there was before is written now. */
const KINDS: Readonly<Record<string, (rest: Row) => Row>> = {
  extraDamage: ({ when, ...rest }) => ({ do: "damage", when: "hit", if: when, ...rest }),
  missDamage: (rest) => ({ do: "damage", when: "miss", ...rest }),
  spellBonus: (rest) => ({ do: "damage", when: "hit", ...rest }),
  // A die of one side always rolls 1.
  healOnKill: ({ hp, ...rest }) => ({ do: "heal", when: "kill", dice: typeof hp === "number" && hp > 0 ? (hp > 1 ? `1d1+${hp - 1}` : "1d1") : undefined, ...rest }),
  gainCondition: (rest) => ({ do: "condition", to: "self", ...rest }),
  shove: ({ saves, stat, ...rest }) => ({ do: "condition", ...rest, save: Array.isArray(saves) && saves.length === 1 ? saves[0] : saves, dcStat: stat }),
  markEnemy: (rest) => ({ do: "mark", ...rest }),
  conceal: (rest) => ({ do: "hide", ...rest }),
  unarmored: (rest) => ({ do: "armor", ...rest }),
  softenHit: (rest) => ({ do: "lessDamage", ...rest }),
  reduceHit: (rest) => ({ do: "lessDamage", ...rest }),
  aim: () => ({ do: "roll", gives: "advantage" }),
  inspire: (rest) => ({ do: "roll", ...rest }),
  cutRoll: (rest) => ({ do: "roll", when: "hurt", ...rest }),
  critFrom: ({ roll }) => ({ do: "roll", when: "always", critFrom: roll }),
  minimumRoll: ({ roll }) => ({ do: "roll", when: "always", atLeast: roll }),
  guardAfterHit: () => ({ do: "roll", when: "hurt", gives: "disadvantage" }),
  packTactics: () => ({ do: "roll", when: "always", gives: "advantage", if: "pack" }),
  attacks: ({ count }) => ({ do: "moreAttacks", when: "always", perAction: count }),
  secondTarget: () => ({ do: "moreAttacks", when: "hit" }),
  extraActions: (rest) => ({ do: "moreActions", ...rest }),
  quicken: () => ({ do: "moreActions", spell: "bonus" }),
};

function effectNow(effect: unknown): unknown {
  if (!isRecord(effect) || typeof effect.do !== "string" || !Object.hasOwn(KINDS, effect.do)) return effect;
  const { do: kind, ...rest } = effect;
  return said(KINDS[kind as string]?.(rest) ?? effect);
}

/** What spells said with fields of their own. */
const SPELL_FIELDS = ["target", "roll", "power", "heals", "addsStat", "damageType", "hits", "maxTargets", "onSave", "extraDamage", "drain", "lingers", "marks", "shield", "summon", "condition", "status"];

/** The effects of an old spell, in the order the engine did them. */
function spellEffects(spell: Row): Row[] {
  const { target, roll, power, heals, addsStat, damageType, hits, maxTargets, onSave, extraDamage, drain, lingers, marks, shield, summon } = spell;
  const condition = spell.condition ?? spell.status;
  const save = roll === "attack" || roll === "none" ? undefined : roll;
  const stat = addsStat === true ? "main" : undefined;
  const to = target === "enemies" ? target : undefined;
  const most = to && maxTargets;
  const harm = { dice: power, stat, damageType, ...(save === undefined ? { roll: roll === "attack" ? roll : undefined, hits } : { save, onSave }), maxTargets: most, extraDamage };
  // One with a save left its condition in place of the damage.
  const hurts = power !== undefined && !(condition !== undefined && save !== undefined);
  return [
    ...(heals === undefined ? [] : [{ do: "heal", to: "ally", dice: heals, stat }]),
    ...(isRecord(marks) ? [{ do: "mark", ...marks }] : []),
    ...(isRecord(shield) ? [{ do: "armor", when: "hurt", ...shield }] : []),
    ...(summon === undefined ? [] : [{ do: "summon", enemies: summon }]),
    ...(hurts ? [{ do: "damage", to, ...harm }] : []),
    ...(hurts && lingers === true ? [{ do: "damage", when: "turnEnd", to, ...harm }] : []),
    ...(drain === undefined ? [] : [{ do: "heal", when: "hit", share: drain }]),
    ...(condition === undefined ? [] : [save === undefined ? { do: "condition", when: "hit", condition } : { do: "condition", to, condition, save, maxTargets: most }]),
  ].map(said);
}

/** Which class learned it, before several could. */
function learnersNow({ class: learner, level, ...rest }: Row): Row {
  if (typeof learner !== "string") return { ...rest, ...(level !== undefined && { level }) };
  return { classes: { [learner]: level ?? 1 }, ...rest };
}

/** One row as it is written now; the same one if nothing in it is old. */
export function upgradeMove(table: "skills" | "spells", old: Row): Row {
  const row = learnersNow(old);
  if (Array.isArray(row.effects)) {
    const { target: _, ...rest } = row;
    return { ...rest, effects: row.effects.map(effectNow) };
  }
  if (table === "skills") return row;
  return { ...Object.fromEntries(Object.entries(row).filter(([field]) => !SPELL_FIELDS.includes(field))), effects: spellEffects(row) };
}

/** What an upgrade changed in a file: the ids of its rows. */
export interface Upgraded {
  file: string;
  ids: string[];
}

/** Rewrites what is old in the skills and the spells of a game, and leaves the rest of each file as it is. `dryRun`: only says what. */
export async function upgradeGame(folder: GameFolder, { dryRun = false } = {}): Promise<Upgraded[]> {
  const done: Upgraded[] = [];
  for (const table of ["skills", "spells"] as const) {
    const file = `${DATA_FOLDER}/${table}.json`;
    const before = await folder.read(file);
    if (before === undefined) continue;
    const rows: unknown = JSON.parse(before);
    const ids: string[] = [];
    let source = before;
    for (const [id, row] of Object.entries(isRecord(rows) ? rows : {})) {
      if (!isRecord(row)) continue;
      const next = upgradeMove(table, row);
      if (sameValue(row, next)) continue;
      ids.push(id);
      for (const field of Object.keys(row)) if (!(field in next)) source = setIn(source, [id, field], undefined);
      for (const [field, value] of Object.entries(next)) if (!sameValue(row[field], value)) source = setIn(source, [id, field], value, field === "classes" ? Object.keys(next)[1] : undefined);
    }
    if (ids.length === 0) continue;
    if (!dryRun) await folder.write(file, source);
    done.push({ file, ids });
  }
  return done;
}
