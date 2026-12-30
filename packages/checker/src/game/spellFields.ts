// The fields of a spell for concentration, what follows a hit, and what grows with its caster.

import { isObj, obj, str, type Obj } from "../data";
import { error, suggestion } from "../report";
import type { Problem } from "../types";
import { savesOf } from "./utils";

/** Spells only heroes cast. */
export const heroesOnly = (spell: Obj): boolean => spell.marks !== undefined || spell.afterHit !== undefined;

const FLAGS = ["addsStat", "concentration", "repeats", "lingers"];
const AFTER = ["melee", "any"];

export function spellFields(where: string, s: Obj, saves: readonly string[]): Problem[] {
  const out: Problem[] = [];
  const bad = (field: string, message: string) => out.push(error(`${where}.${field}`, message));
  for (const field of FLAGS) if (s[field] !== undefined && typeof s[field] !== "boolean") bad(field, `This is true or false. It is ${JSON.stringify(s[field])}.`);
  if (s.cantrip !== undefined && typeof s.cantrip !== "boolean" && s.cantrip !== "hits") bad("cantrip", `This is true (one more die as the hero grows) or "hits" (one more hit). It is ${JSON.stringify(s.cantrip)}.`);
  const saved = saves.includes(str(s.roll) ?? "");
  if (s.addsStat === true && s.power === undefined && s.heals === undefined) bad("addsStat", `It adds the main stat to "power" or "heals", and it has neither.`);
  if (s.onSave !== undefined) {
    if (s.onSave !== "none") bad("onSave", `This is "none" (nothing on a save), or leave it out for half. It is ${JSON.stringify(s.onSave)}.`);
    else if (!saved || s.power === undefined) bad("onSave", `It says what a save leaves of the damage: it needs "power" and a save "roll" (${saves.join(", ")}).`);
  }
  for (const field of ["repeats", "lingers", "marks"]) {
    if (s[field] !== undefined && s[field] !== false && s.concentration !== true) bad(field, `"${field}" lasts while the hero keeps the spell up. Add concentration: true.`);
  }
  if (s.lingers === true && (!saved || s.power === undefined)) bad("lingers", `It hurts again at the end of each enemy's turn: it needs "power" and a save "roll" (${saves.join(", ")}).`);
  if (s.marks !== undefined) {
    if (!isObj(s.marks)) bad("marks", `The extra damage on the marked enemy, like { "dice": "1d6" }.`);
    const { spells } = obj(s.marks);
    if (spells !== undefined && typeof spells !== "boolean") bad("marks.spells", `This is true or false. It is ${JSON.stringify(spells)}.`);
    if (s.target !== "enemy") bad("target", `"marks" needs an enemy to mark. Set target: "enemy".`);
  }
  if (s.afterHit !== undefined) {
    const after = str(s.afterHit) ?? "";
    if (!AFTER.includes(after)) bad("afterHit", `This is "melee" or "any". ${suggestion(after, AFTER)}`);
    if (s.roll !== "none") bad("roll", `A spell cast after a hit doesn't roll. Set roll: "none".`);
    if (s.power === undefined) bad("afterHit", `It adds damage to a hit. Add "power".`);
    if (s.target !== "enemy") bad("target", `It goes at the enemy that was hit. Set target: "enemy".`);
    if (s.reaction === true) bad("reaction", `A spell cast after a hit is not a reaction. Keep one of the two.`);
  }
  return out;
}

/** The save that keeps a spell with `concentration` up. */
export function concentrationRule(game: Obj): Problem[] {
  const { concentration } = obj(game.rules);
  if (concentration === undefined) return [];
  const save = str(obj(concentration).save) ?? "";
  const known = savesOf(game);
  return known.includes(save) ? [] : [error("rules.concentration.save", `There is no save "${save}". ${suggestion(save, known)}`)];
}
