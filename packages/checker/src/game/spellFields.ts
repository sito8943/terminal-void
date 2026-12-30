// What a spell says about itself, besides its effects: how it is cast, kept up, and what grows with its caster.

import { namedCondition } from "./conditions";
import { isObj, obj, str, type Obj } from "../data";
import { error, suggestion } from "../report";
import type { Problem } from "../types";
import { isForEnemies, isUsed, ruleOf } from "./effects";
import { blocksOf, savesOf } from "./utils";

/** Spells only heroes cast. */
export const heroesOnly = (spell: Obj): boolean => spell.afterHit !== undefined || blocksOf(spell).some((b) => b.do === "mark");

/** An enemy can cast it at the hero, or on itself from a mechanic: only what is for an ally does nothing for it. */
export const hurtsHero = (spell: Obj): boolean => blocksOf(spell).some((b) => isUsed(b) && isForEnemies(b) && ruleOf(b)?.enemies === true);

/** How each field of the old spells is written now, in "effects". */
export const OLD: Readonly<Record<string, string>> = {
  power: `{ "do": "damage", "dice": … }`,
  heals: `{ "do": "heal", "to": "ally", "dice": … }`,
  drain: `{ "do": "heal", "when": "hit", "share": … }`,
  marks: `{ "do": "mark", "dice": … }`,
  shield: `{ "do": "armor", "when": "hurt", "ac": … }`,
  lingers: `another "damage" effect with "when": "turnEnd"`,
  summon: `{ "do": "summon", "enemies": [ … ] }`,
  condition: `{ "do": "condition", "condition": …, "save": … }`,
  status: `{ "do": "condition", "condition": …, "save": … }`,
  roll: `"roll": "attack" or "save": "<a save>" of the effect; nothing when it always lands`,
  target: `"to" of the effect: "ally", "enemy" or "enemies"`,
  addsStat: `"stat": "main" of the effect`,
  damageType: `"damageType" of the effect`,
  hits: `"hits" of the effect`,
  maxTargets: `"maxTargets" of the effect`,
  onSave: `"onSave" of the effect`,
  extraDamage: `"extraDamage" of the effect`,
};

const FLAGS = ["concentration", "repeats", "bonusAction", "reaction"];
const AFTER = ["melee", "any"];

export function spellFields(where: string, s: Obj): Problem[] {
  const out: Problem[] = [];
  const bad = (field: string, message: string) => out.push(error(`${where}.${field}`, message));
  for (const [field, now] of Object.entries(OLD)) if (s[field] !== undefined) bad(field, `"${field}" is gone from spells: what a spell does is in "effects", as in skills. Now it is ${now}.`);
  for (const field of FLAGS) if (s[field] !== undefined && typeof s[field] !== "boolean") bad(field, `This is true or false. It is ${JSON.stringify(s[field])}.`);
  if (s.cantrip !== undefined && typeof s.cantrip !== "boolean" && s.cantrip !== "hits") bad("cantrip", `This is true (one more die as the hero grows) or "hits" (one more hit). It is ${JSON.stringify(s.cantrip)}.`);
  if (s.repeats === true && s.concentration !== true) bad("repeats", `It is cast again for free while the hero keeps it up. Add concentration: true.`);
  if (s.bonusAction === true && s.reaction === true) bad("bonusAction", `A reaction takes no bonus action. Keep one of the two.`);
  const effects = blocksOf(s);
  const hurts = effects.some((b) => b.do === "damage" && isUsed(b));
  if (s.reaction === true && effects.some((b) => b.do === "armor") && effects.some(isUsed)) bad("effects", `A reaction spell raises "armor" against a hit, or answers the enemy that hurt the hero. Keep one of the two.`);
  if (s.afterHit !== undefined) {
    const after = str(s.afterHit) ?? "";
    if (!AFTER.includes(after)) bad("afterHit", `This is "melee" or "any". ${suggestion(after, AFTER)}`);
    if (!hurts) bad("afterHit", `It adds damage to a hit. Add a "damage" effect.`);
    if (effects.some((b) => b.roll === "attack")) bad("effects", `A spell cast after a hit doesn't roll to attack. Remove "roll".`);
    if (s.reaction === true) bad("reaction", `A spell cast after a hit is not a reaction. Keep one of the two.`);
  }
  return out;
}

/** A spell has to do something when it is cast, or when it answers a hit. */
export function usefulSpell(where: string, s: Obj): Problem[] {
  // The old fields say what to do already.
  if (s.effects === undefined && Object.keys(OLD).some((field) => s[field] !== undefined)) return [];
  if (s.effects !== undefined && (!Array.isArray(s.effects) || !s.effects.every(isObj))) return [error(`${where}.effects`, `This is a list of effects, like [{ "do": "damage", "dice": "1d8" }].`)];
  const effects = blocksOf(s);
  if (s.reaction === true ? effects.some((b) => b.do === "armor" || (isUsed(b) && isForEnemies(b))) : effects.some((b) => isUsed(b) || b.do === "armor")) return [];
  const fix = s.reaction === true ? `A reaction spell works with "armor" (against a hit) or with what is for an enemy, like "damage" (to who hurt the hero).` : `Add an effect, like { "do": "damage", "dice": "1d8" }, "heal" or "condition".`;
  return [error(where, `This spell does nothing. ${fix}`)];
}

/** The condition the surprised side starts a battle with. */
export function surprisedRule(game: Obj): Problem[] {
  const { surprised } = obj(game.rules);
  return surprised === undefined ? [] : namedCondition(game, "rules.surprised", surprised);
}

/** The save that keeps a spell with `concentration` up. */
export function concentrationRule(game: Obj): Problem[] {
  const { concentration } = obj(game.rules);
  if (concentration === undefined) return [];
  const save = str(obj(concentration).save) ?? "";
  const known = savesOf(game);
  return known.includes(save) ? [] : [error("rules.concentration.save", `There is no save "${save}". ${suggestion(save, known)}`)];
}
