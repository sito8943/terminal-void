import { SKILL_KEYS, SKILLS, type SkillKey } from "../data";
import { line, msg, ref } from "../messages";
import { maxHp } from "../stats";
import type { BattlePhase, Character, Dice, Message, Skill } from "../types";

/** Skills the hero knows (from their class). */
export const skillsOf = (c: Character): SkillKey[] => SKILL_KEYS.filter((k) => SKILLS[k].class === c.stats.id);

/** What a skill rolls for this hero, or null for the ones that don't roll. */
export function skillDice(c: Character, key: SkillKey): Dice | null {
  const { power, powerPerLevel = 0 }: Skill = SKILLS[key];
  return power ? { ...power, bonus: power.bonus + powerPerLevel * (c.level - 1) } : null;
}

export const skillUsesLeft = (battle: BattlePhase, key: SkillKey): number => SKILLS[key].uses - (battle.effects.used[key] ?? 0);

/** Why the hero can't use this skill now, or null if they can. `target` only matters for skills aimed at one enemy. */
export function skillError(c: Character, battle: BattlePhase, key: SkillKey, target: number): Message | null {
  if (!skillsOf(c).includes(key)) return line("error.unknownSkill", "error");
  if (skillUsesLeft(battle, key) <= 0) return msg("error.skillSpent", { skill: ref("skill", key) }, "error");
  if (SKILLS[key].target === "enemy" && !((battle.enemies[target]?.hp ?? 0) > 0)) return line("error.noTarget", "error");
  if (key === "second_wind" && c.hp >= maxHp(c.stats, c.level)) return line("inventory.hpFull", "warn");
  if (key === "sneak_attack" && !battle.heroFirst && !battle.effects.hidden) return line("error.sneakNotReady", "warn");
  return null;
}
