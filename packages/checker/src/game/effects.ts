// What is true of every effect of a skill or a spell: a kind there is, for someone it can be for, at a moment it can happen.

import { EFFECTS, type EffectKind } from "@terminal-void/engine";
import { str, type Obj } from "../data";
import { error, suggestion } from "../report";
import type { Problem } from "../types";
import { SKILL_BLOCKS } from "./constants";
import { blocksOf } from "./utils";

const KINDS_OF_ROW = { skill: "skills", spell: "spells" } as const;

export const ruleOf = (b: Obj) => (SKILL_BLOCKS.includes(str(b.do) ?? "") ? EFFECTS[b.do as EffectKind] : undefined);

/** When an effect happens: what it says, or the moment its kind usually has. */
export const momentOf = (b: Obj): string | undefined => {
  const usual = ruleOf(b)?.when;
  // `when` of "extraDamage" is a condition, not a moment.
  return usual !== undefined && usual.length > 1 && str(b.when) !== undefined ? str(b.when) : usual?.[0];
};
export const isUsed = (b: Obj): boolean => momentOf(b) === "use";
/** Who an effect is for: what it says, or who its kind is usually for. */
export const toOf = (b: Obj): string | undefined => str(b.to) ?? ruleOf(b)?.to[0];
export const isForEnemies = (b: Obj): boolean => toOf(b) === "enemy" || toOf(b) === "enemies";

/** The kind, who it is for and when. `keptUp`: the hero concentrates on it, so it can go on hurting. */
export function effects(where: string, row: Obj, kind: "skill" | "spell"): Problem[] {
  const all = blocksOf(row);
  const landing = all.some((b) => b.do === "damage");
  return all.flatMap((b, i) => {
    const at = `${where}.effects[${i}]`;
    const name = str(b.do) ?? "";
    const rule = ruleOf(b);
    if (rule === undefined) return [error(`${at}.do`, `There is no effect "${name}". ${suggestion(name, SKILL_BLOCKS)}`)];
    const out: Problem[] = [];
    const to: readonly string[] = rule.to;
    const when: readonly string[] = rule.when;
    if (rule.only !== undefined && rule.only !== kind) out.push(error(`${at}.do`, `"${name}" is only for ${KINDS_OF_ROW[rule.only]}. Move it to one, or use another effect.`));
    if (b.to !== undefined && !to.includes(str(b.to) ?? "")) out.push(error(`${at}.to`, `"${name}" can't be for ${JSON.stringify(b.to)}. Use: ${to.join(", ")}.`));
    if (when.length > 1 && b.when !== undefined && !when.includes(str(b.when) ?? "")) out.push(error(`${at}.when`, `"${name}" can't happen at ${JSON.stringify(b.when)}. Use: ${when.join(", ")}.`));
    else if (when.length > 1 && b.when === "hit" && !landing) out.push(error(`${at}.when`, `It happens when the damage lands, and there is no "damage" effect. Add one, or remove "when".`));
    else if (b.when === "turnEnd" && row.concentration !== true) {
      out.push(error(`${at}.when`, kind === "spell" ? `It hurts at the end of each enemy's turn while the hero keeps the spell up. Add concentration: true.` : `Only spells with "concentration" go on hurting at the end of a turn. Remove "when".`));
    }
    return out;
  });
}
