import { cantAttack, isForAttacksNow } from "../battle/conditions";
import { learnLevel, lookup, type GameData } from "../game-data";
import { line, msg, ref } from "../messages";
import { maxHp, weaponCrit } from "../stats";
import type { BattlePhase, Character, Dice, Message, SkillEffect } from "../types";
import { PASSIVE } from "./constants";
import type { EffectOf, KnownEffect, SkillEffectKind } from "./types";

/** Every skill of the hero's class, learned or not. */
export const classSkills = (game: GameData, c: Character): string[] =>
  Object.keys(game.skills).filter((k) => learnLevel(lookup(game, "skills", k), c.stats.id) !== undefined);

/** Skills the hero knows at their level. */
export const skillsOf = (game: GameData, c: Character): string[] =>
  classSkills(game, c).filter((k) => (learnLevel(lookup(game, "skills", k), c.stats.id) ?? 1) <= c.level);

/** The blocks of this kind in the skills the hero knows, in the order of the game's table. */
export function knownEffects<K extends SkillEffectKind>(game: GameData, c: Character, kind: K): KnownEffect<K>[] {
  const ofKind = (effect: SkillEffect): effect is EffectOf<K> => effect.do === kind;
  return skillsOf(game, c).flatMap((key) => lookup(game, "skills", key).effects.filter(ofKind).map((effect) => ({ key, effect })));
}

/** What a block rolls for this hero, or null for the ones that don't roll. */
export function effectDice(effect: SkillEffect, level: number): Dice | null {
  switch (effect.do) {
    case "heal":
      return { ...effect.dice, bonus: effect.dice.bonus + (effect.perLevel ?? 0) * level };
    case "extraDamage": {
      const more = effect.moreDieEvery ? Math.floor((level - 1) / effect.moreDieEvery) : 0;
      return { ...effect.dice, count: effect.dice.count + more };
    }
    case "cutRoll":
      return effect.dice;
    default:
      return null;
  }
}

/** What a skill rolls for this hero (its first block that rolls), or null. */
export const skillDice = (game: GameData, c: Character, key: string): Dice | null =>
  lookup(game, "skills", key).effects.map((e) => effectDice(e, c.level)).find((dice) => dice !== null) ?? null;

/** Attacks in one attack action. */
export const attacksPerAction = (game: GameData, c: Character): number =>
  Math.max(1, ...knownEffects(game, c, "attacks").map(({ effect }) => effect.count));

/** Lowest attack d20 that is a critical hit for this hero. */
export const critRoll = (game: GameData, c: Character): number =>
  Math.min(weaponCrit(game, c), ...knownEffects(game, c, "critFrom").map(({ effect }) => effect.roll));

/** Uses left in this battle; null if there is no limit. */
export function skillUsesLeft(game: GameData, battle: Pick<BattlePhase, "effects">, key: string): number | null {
  const { uses } = lookup(game, "skills", key);
  return uses === undefined ? null : uses - (battle.effects.used[key] ?? 0);
}

/** Why this block would do nothing now, or null. */
export function wasted(game: GameData, c: Character, { budget, effects, enemies }: Pick<BattlePhase, "budget" | "effects" | "enemies">, effect: SkillEffect, target = -1): Message | null {
  switch (effect.do) {
    case "heal":
      return c.hp >= maxHp(game, c.stats, c.level) ? line("inventory.hpFull", "warn") : null;
    case "markEnemy":
      return effects.marked !== null && (enemies[effects.marked]?.hp ?? 0) > 0 ? line("error.alreadyMarked", "warn") : null;
    case "conceal":
      return effects.hidden ? line("error.alreadyHidden", "warn") : null;
    case "shove":
      if (enemies[target]?.conditionImmunities?.includes(effect.condition)) return line("error.conditionImmune", "warn");
      return (effects.conditions[target] ?? []).includes(effect.condition) ? line("error.alreadyProne", "warn") : null;
    case "gainCondition":
      if (effects.heroConditions.includes(effect.condition)) return msg("error.alreadyHas", { enemy: c.name, condition: effect.condition }, "warn");
      return budget.actions + budget.attacks <= 0 && isForAttacksNow(game, effect.condition) ? line("error.noAttackLeft", "warn") : null;
    case "moreAttacks": {
      const condition = cantAttack(game, effects.heroConditions);
      return condition === undefined ? null : msg("error.cantAttack", { condition }, "warn");
    }
    case "aim":
      if (effects.hidden) return line("error.alreadyHidden", "warn");
      return budget.actions + budget.attacks <= 0 ? line("error.nothingToAim", "warn") : null;
    default:
      return null;
  }
}

/** Why the hero can't use this skill now, or null if they can. `target` only matters for skills aimed at one enemy. */
export function skillError(game: GameData, c: Character, battle: BattlePhase, key: string, target: number): Message | null {
  if (!skillsOf(game, c).includes(key)) return line("error.unknownSkill", "error");
  const { cost, target: aim, effects, hp } = lookup(game, "skills", key);
  if (cost === "passive" || cost === "reaction") return msg("error.skillPassive", { skill: ref("skill", key) }, "warn");
  if (skillUsesLeft(game, battle, key) === 0) return msg("error.skillSpent", { skill: ref("skill", key) }, "error");
  if (cost === "bonus" && !battle.budget.bonus) return line("error.noBonus", "warn");
  if (cost === "action" && battle.budget.actions <= 0) return line("error.noAction", "warn");
  if (hp && c.hp <= hp) return msg("error.notEnoughHp", { cost: hp }, "error");
  if (aim === "enemy" && !((battle.enemies[target]?.hp ?? 0) > 0)) return line("error.noTarget", "error");
  // Refused only if nothing it does would work.
  const errors = effects.filter((e) => !PASSIVE.has(e.do)).map((e) => wasted(game, c, battle, e, target));
  return errors.every((e) => e !== null) ? (errors[0] ?? null) : null;
}
