import { EXTRA_ATTACKS, IMPROVED_CRIT, SKILL_KEYS, SKILLS, SNEAK_LEVELS_PER_DIE, type SkillKey } from "../data";
import { line, msg, ref } from "../messages";
import { maxHp, weaponCrit } from "../stats";
import type { BattlePhase, Character, Dice, Message, Skill } from "../types";

/** Every skill of the hero's class, learned or not. */
export const classSkills = (c: Character): SkillKey[] => SKILL_KEYS.filter((k) => SKILLS[k].class === c.stats.id);

/** Skills the hero knows at their level. */
export const skillsOf = (c: Character): SkillKey[] => classSkills(c).filter((k) => SKILLS[k].level <= c.level);

/** What a skill rolls for this hero, or null for the ones that don't roll. */
export function skillDice(c: Character, key: SkillKey): Dice | null {
  const { power }: Skill = SKILLS[key];
  if (!power) return null;
  if (key === "second_wind") return { ...power, bonus: c.level };
  if (key === "sneak_attack") return { ...power, count: Math.ceil(c.level / SNEAK_LEVELS_PER_DIE) };
  return power;
}

/** Attacks in one attack action. */
export const attacksPerAction = (c: Character): number =>
  skillsOf(c).some((k) => k === "extra_attack" || k === "extra_shot") ? EXTRA_ATTACKS : 1;

/** Lowest attack d20 that is a critical hit for this hero. */
export const critRoll = (c: Character): number =>
  skillsOf(c).includes("improved_critical") ? Math.min(IMPROVED_CRIT, weaponCrit(c)) : weaponCrit(c);

/** Uses left in this battle; null if there is no limit. */
export function skillUsesLeft(battle: BattlePhase, key: SkillKey): number | null {
  const { uses }: Skill = SKILLS[key];
  return uses === undefined ? null : uses - (battle.effects.used[key] ?? 0);
}

/** Why the hero can't use this skill now, or null if they can. `target` only matters for skills aimed at one enemy. */
export function skillError(c: Character, battle: BattlePhase, key: SkillKey, target: number): Message | null {
  const { budget, effects, enemies } = battle;
  const standing = (i: number) => (enemies[i]?.hp ?? 0) > 0;
  if (!skillsOf(c).includes(key)) return line("error.unknownSkill", "error");
  const { cost, target: aim }: Skill = SKILLS[key];
  if (cost === "passive" || cost === "reaction") return msg("error.skillPassive", { skill: ref("skill", key) }, "warn");
  if (skillUsesLeft(battle, key) === 0) return msg("error.skillSpent", { skill: ref("skill", key) }, "error");
  if (cost === "bonus" && !budget.bonus) return line("error.noBonus", "warn");
  if (aim === "enemy" && !standing(target)) return line("error.noTarget", "error");
  if (key === "second_wind" && c.hp >= maxHp(c.stats, c.level)) return line("inventory.hpFull", "warn");
  if (key === "hunters_mark" && effects.marked !== null && standing(effects.marked)) return line("error.alreadyMarked", "warn");
  if ((key === "hide" || key === "steady_aim") && effects.hidden) return line("error.alreadyHidden", "warn");
  if (key === "steady_aim" && budget.actions + budget.attacks <= 0) return line("error.nothingToAim", "warn");
  return null;
}
