// What is true of every effect of a skill or a spell: a kind there is, for someone it can be for, at a moment it can happen.

import { EFFECTS, type EffectKind, type EffectMoment, type EffectRule } from "@terminal-void/engine";
import { str, type Obj } from "../data";
import { error, suggestion } from "../report";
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
export const isForEnemies = (b: Obj): boolean => toOf(b) === "enemy" || toOf(b) === "enemies";

/** What an effect needs around it to happen at its moment. */
function moment(at: string, b: Obj, row: Obj, kind: "skill" | "spell"): Problem[] {
  const name = str(b.do) ?? "";
  if (b.when === "hit" && (name === "heal" || name === "condition") && !blocksOf(row).some((other) => other.do === "damage" && isUsed(other))) {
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

/** The kind, who it is for and when. */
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
      ...(b.to !== undefined && !to.includes(str(b.to) ?? "") ? [error(`${at}.to`, `"${name}" can't be for ${JSON.stringify(b.to)}. Use: ${to.join(", ")}.`)] : []),
    ];
  });
}
