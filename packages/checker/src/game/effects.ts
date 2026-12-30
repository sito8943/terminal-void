// What is true of every effect of a skill or a spell: a kind there is, for someone it can be for, at a moment it can happen.

import { EFFECTS, type EffectForms, type EffectKind, type EffectMoment, type EffectRule } from "@terminal-void/engine";
import { str, type Obj } from "../data";
import { error, suggestion } from "../report";
import { FORMS, MOVE_FIELDS } from "../rules/constants";
import type { FieldRule, FormRule } from "../rules/types";
import type { Problem } from "../types";
import { EFFECT_KINDS, OLD_KINDS } from "./constants";
import { blocksOf } from "./utils";

const KINDS_OF_ROW = { skill: "skills", spell: "spells" } as const;

/** What each moment of an effect of this kind allows, or nothing if there is no such kind. */
const momentsOf = (b: Obj): Readonly<Partial<Record<string, EffectRule>>> => (EFFECT_KINDS.includes(str(b.do) ?? "") ? EFFECTS[b.do as EffectKind] : {});

/** When an effect happens: what it says, or the moment its kind usually has. */
export const momentOf = (b: Obj): string | undefined => str(b.when) ?? Object.keys(momentsOf(b))[0];
export const ruleOf = (b: Obj): EffectRule | undefined => momentsOf(b)[momentOf(b) ?? ""];
/** An effect by its kind and its moment, as the engine tells them apart: "damage.hit". */
export const kindOf = (b: Obj): string => `${str(b.do) ?? ""}.${momentOf(b) ?? ""}`;
export const isUsed = (b: Obj): boolean => momentOf(b) === "use";
/** Who an effect is for: what it says, or who its kind is usually for. */
export const toOf = (b: Obj): string | undefined => str(b.to) ?? ruleOf(b)?.to[0];
export const isForEnemies = (b: Obj): boolean => ["enemy", "enemies", "all"].includes(toOf(b) ?? "");

/** The kinds that at `hit` go with the damage of the same skill or spell. */
const LANDS: readonly string[] = ["heal", "condition", "runAway"];
/** It happens because the damage of the same skill or spell lands. */
export const isLanding = (b: Obj): boolean => momentOf(b) === "hit" && LANDS.includes(str(b.do) ?? "");

/** What an effect needs around it to happen at its moment. */
function moment(at: string, b: Obj, row: Obj, kind: "skill" | "spell"): Problem[] {
  const name = str(b.do) ?? "";
  if (b.when === "hit" && LANDS.includes(name) && !blocksOf(row).some((other) => other.do === "damage" && isUsed(other))) {
    return [error(`${at}.when`, `It happens when the damage lands, and there is no "damage" effect. Add one, or remove "when".`)];
  }
  if (b.when !== "turnEnd" || row.concentration === true) return [];
  return [error(`${at}.when`, kind === "spell" ? `It hurts at the end of each enemy's turn while the hero keeps the spell up. Add concentration: true.` : `Only spells with "concentration" go on hurting at the end of a turn. Remove "when".`)];
}

/** An effect that only the other table can have, at this moment or at all. */
function misplaced(at: string, b: Obj, only: "skill" | "spell", kind: "skill" | "spell"): Problem {
  const other = (Object.entries(momentsOf(b)) as [EffectMoment, EffectRule][]).find(([, rule]) => rule.only === undefined || rule.only === kind);
  if (other === undefined) return error(`${at}.do`, `"${str(b.do) ?? ""}" is only for ${KINDS_OF_ROW[only]}. Move it to one, or use another effect.`);
  return error(`${at}.when`, `"${str(b.do) ?? ""}" with when: "${momentOf(b) ?? ""}" is only for ${KINDS_OF_ROW[only]}. In ${KINDS_OF_ROW[kind]}, write when: "${other[0]}".`);
}

/** What every effect can say, whatever it does. */
const COMMON = ["do", "when", "to"];

const formOf = (form: string): FormRule<string> | undefined => FORMS[form as keyof EffectForms];
const listed = (names: readonly string[]): string => names.map((name) => JSON.stringify(name)).join(" or ");

/** Fields this effect doesn't have, or not for who it is for. They would do nothing, and nobody would know. */
function fields(at: string, b: Obj): Problem[] {
  const name = str(b.do) ?? "";
  const known: Readonly<Record<string, FieldRule | null | undefined>> = formOf(kindOf(b))?.fields ?? {};
  const names = Object.keys(known).filter((field) => known[field] !== null);
  return Object.keys(b).flatMap((field) => {
    if (COMMON.includes(field) || b[field] === undefined) return [];
    const rule = known[field];
    if (rule) {
      const isFor = rule.to === undefined || (rule.to as readonly unknown[]).includes(toOf(b));
      return isFor ? [] : [error(`${at}.${field}`, `"${field}" is only for effects with to: ${listed(rule.to ?? [])}, and this one is for "${toOf(b) ?? ""}". Change "to", or remove "${field}".`)];
    }
    const elsewhere = Object.keys(momentsOf(b)).filter((when) => formOf(`${name}.${when}`)?.fields[field]);
    if (elsewhere.length > 0) return [error(`${at}.${field}`, `"${name}" has "${field}" only with when: ${listed(elsewhere)}, and this one happens at "${momentOf(b) ?? ""}". Change "when", or remove "${field}".`)];
    return [error(`${at}.${field}`, names.length > 0 ? `"${name}" has no "${field}". ${suggestion(field, names)}` : `"${name}" with when: "${momentOf(b) ?? ""}" takes no other fields. Remove "${field}".`)];
  });
}

/** Fields that neither skills nor spells have, or only the other ones. `told`: old ones, with a problem of their own. */
export function rowFields(where: string, row: Obj, kind: "skill" | "spell", told: readonly string[]): Problem[] {
  const own = Object.keys(MOVE_FIELDS[KINDS_OF_ROW[kind]].fields);
  const other = kind === "skill" ? "spells" : "skills";
  return Object.keys(row).flatMap((field) => {
    if (row[field] === undefined || field === "id" || own.includes(field) || told.includes(field)) return [];
    if (field in MOVE_FIELDS[other].fields) return [error(`${where}.${field}`, `Only ${other} have it. Remove "${field}".`)];
    return [error(`${where}.${field}`, `A ${kind} has no "${field}". ${suggestion(field, own)}`)];
  });
}

/** The kind, who it is for, when, and the fields it has. */
export function effects(where: string, row: Obj, kind: "skill" | "spell"): Problem[] {
  return blocksOf(row).flatMap((b, i) => {
    const at = `${where}.effects[${i}]`;
    const name = str(b.do) ?? "";
    if (!EFFECT_KINDS.includes(name)) {
      const now = OLD_KINDS[name];
      return [error(`${at}.do`, now === undefined ? `There is no effect "${name}". ${suggestion(name, EFFECT_KINDS)}` : `"${name}" is written in another way now: ${now}.`)];
    }
    const rule = ruleOf(b);
    if (rule === undefined || (b.when !== undefined && str(b.when) === undefined)) return [error(`${at}.when`, `"${name}" can't happen at ${JSON.stringify(b.when)}. Use: ${Object.keys(momentsOf(b)).join(", ")}.`)];
    const to: readonly string[] = rule.to;
    return [
      ...(rule.only !== undefined && rule.only !== kind ? [misplaced(at, b, rule.only, kind)] : moment(at, b, row, kind)),
      ...(b.to !== undefined && !to.includes(str(b.to) ?? "") ? [error(`${at}.to`, `"${name}" can't be for ${JSON.stringify(b.to)}. Use: ${to.join(", ")}.`)] : fields(at, b)),
    ];
  });
}
