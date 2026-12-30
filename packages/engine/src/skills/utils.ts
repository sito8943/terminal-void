import { isPassive } from "../effects/moments";
import { aimError, aimsOf, effectDice, heroUser } from "../effects/utils";
import type { AimTarget, Effect, EffectUser, PassiveEffects } from "../effects/types";
import { learnLevel, lookup, type GameData } from "../game-data";
import { line, msg, ref } from "../messages";
import { weaponCrit } from "../stats";
import type { BattlePhase, Character, Dice, Message, Skill } from "../types";
import type { KnownEffect } from "./types";

/** Every skill of the hero's class, learned or not. */
export const classSkills = (game: GameData, c: Character): string[] =>
  Object.keys(game.skills).filter((k) => learnLevel(lookup(game, "skills", k), c.stats.id) !== undefined);

/** Skills the hero knows at their level. */
export const skillsOf = (game: GameData, c: Character): string[] =>
  classSkills(game, c).filter((k) => (learnLevel(lookup(game, "skills", k), c.stats.id) ?? 1) <= c.level);

/** The effects of this kind that work by themselves at this moment, in these skills. */
export function passivesIn<K extends keyof PassiveEffects>(game: GameData, skills: readonly string[], kind: K): KnownEffect<PassiveEffects[K]>[] {
  const ofKind = (effect: Effect): effect is PassiveEffects[K] => isPassive(effect, kind);
  return skills.flatMap((key) => lookup(game, "skills", key).effects.filter(ofKind).map((effect) => ({ key, effect })));
}

/** The same in the skills the hero knows, in the order of the game's table. */
export const knownEffects = <K extends keyof PassiveEffects>(game: GameData, c: Character, kind: K): KnownEffect<PassiveEffects[K]>[] => passivesIn(game, skillsOf(game, c), kind);

/** What a skill rolls for this hero (its first effect that rolls), or null. */
export const skillDice = (game: GameData, c: Character, key: string): Dice | null =>
  lookup(game, "skills", key).effects.map((e) => effectDice(e, heroUser(game, c))).find((dice) => dice !== null) ?? null;

/** Attacks in one attack action. */
export const attacksPerAction = (game: GameData, c: Character): number =>
  Math.max(1, ...knownEffects(game, c, "moreAttacks.always").map(({ effect }) => effect.perAction));

/** Lowest attack d20 that is a critical hit for this hero. */
export const critRoll = (game: GameData, c: Character): number =>
  Math.min(weaponCrit(game, c), ...knownEffects(game, c, "roll.always").flatMap(({ effect }) => effect.critFrom ?? []));

/** The skill whose uses this one spends: another's, or its own. */
const poolOf = (game: GameData, { id, sharesUses }: Skill): Skill => lookup(game, "skills", sharesUses ?? id);

/** How many uses a skill has in one battle for its user; null if there is no limit. */
export function usesFor(game: GameData, skill: Skill, { level, modifier }: EffectUser): number | null {
  const { uses } = poolOf(game, skill);
  if (uses === undefined) return null;
  return typeof uses === "number" ? uses : Math.max((uses.perLevel ?? 0) * level + (uses.stat === undefined ? 0 : modifier(uses.stat)), 1);
}

/** How many times it can still be used, from what each skill has spent; null if there is no limit. */
export function usesLeftOf(game: GameData, skill: Skill, user: EffectUser, used: Readonly<Partial<Record<string, number>>>): number | null {
  const all = usesFor(game, skill, user);
  return all === null ? null : Math.floor((all - (used[poolOf(game, skill).id] ?? 0)) / (skill.spends ?? 1));
}

/** What each skill has spent once this one is used, or `amount` of its uses are. */
export function spendUses(game: GameData, used: Readonly<Partial<Record<string, number>>>, skill: Skill, amount = skill.spends ?? 1): Partial<Record<string, number>> {
  const { id } = poolOf(game, skill);
  return { ...used, [id]: (used[id] ?? 0) + amount };
}

/** Times the hero can use it in one battle; null if there is no limit. */
export function skillUses(game: GameData, c: Character, key: string): number | null {
  const skill = lookup(game, "skills", key);
  const all = usesFor(game, skill, heroUser(game, c));
  return all === null ? null : Math.floor(all / (skill.spends ?? 1));
}

/** Uses left in this battle; null if there is no limit. */
export const skillUsesLeft = (game: GameData, c: Character, battle: Pick<BattlePhase, "effects">, key: string): number | null =>
  usesLeftOf(game, lookup(game, "skills", key), heroUser(game, c), battle.effects.used);

/** Who its user has to choose among to use this skill: allies (themselves), enemies, both, or nobody. */
export const skillAims = (game: GameData, key: string): { ally: boolean; enemy: boolean } => aimsOf(lookup(game, "skills", key).effects);

/** Why the hero can't use this skill now, or null if they can. `target` only matters for skills with something to aim (see skillAims). */
export function skillError(game: GameData, c: Character, battle: BattlePhase, key: string, target: AimTarget): Message | null {
  if (!skillsOf(game, c).includes(key)) return line("error.unknownSkill", "error");
  const { cost, effects, hp } = lookup(game, "skills", key);
  if (cost === "passive" || cost === "reaction") return msg("error.skillPassive", { skill: ref("skill", key) }, "warn");
  // Leaving a form costs no use.
  const leaves = !!battle.effects.form && effects.some((e) => e.do === "shapeshift");
  if (!leaves && skillUsesLeft(game, c, battle, key) === 0) return msg("error.skillSpent", { skill: ref("skill", key) }, "error");
  if (cost === "bonus" && !battle.budget.bonus) return line("error.noBonus", "warn");
  if (cost === "action" && battle.budget.actions <= 0) return line("error.noAction", "warn");
  if (hp && c.hp <= hp) return msg("error.notEnoughHp", { cost: hp }, "error");
  return aimError(game, c, battle, { ref: "skill", id: key }, target);
}
