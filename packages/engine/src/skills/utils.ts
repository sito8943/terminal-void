import { lookup, type GameData } from "../game-data";
import { line, msg, ref } from "../messages";
import { maxHp, weaponCrit } from "../stats";
import type { BattlePhase, Character, Dice, Message } from "../types";

/** Every skill of the hero's class, learned or not. */
export const classSkills = (game: GameData, c: Character): string[] =>
  Object.keys(game.skills).filter((k) => lookup(game, "skills", k).class === c.stats.id);

/** Skills the hero knows at their level. */
export const skillsOf = (game: GameData, c: Character): string[] =>
  classSkills(game, c).filter((k) => lookup(game, "skills", k).level <= c.level);

/** What a skill rolls for this hero, or null for the ones that don't roll. */
export function skillDice(game: GameData, c: Character, key: string): Dice | null {
  const { power } = lookup(game, "skills", key);
  if (!power) return null;
  if (key === "second_wind") return { ...power, bonus: c.level };
  if (key === "sneak_attack") return { ...power, count: Math.ceil(c.level / game.rules.sneakLevelsPerDie) };
  return power;
}

/** Attacks in one attack action. */
export const attacksPerAction = (game: GameData, c: Character): number =>
  skillsOf(game, c).some((k) => k === "extra_attack" || k === "extra_shot") ? game.rules.extraAttacks : 1;

/** Lowest attack d20 that is a critical hit for this hero. */
export const critRoll = (game: GameData, c: Character): number =>
  skillsOf(game, c).includes("improved_critical") ? Math.min(game.rules.improvedCrit, weaponCrit(game, c)) : weaponCrit(game, c);

/** Uses left in this battle; null if there is no limit. */
export function skillUsesLeft(game: GameData, battle: BattlePhase, key: string): number | null {
  const { uses } = lookup(game, "skills", key);
  return uses === undefined ? null : uses - (battle.effects.used[key] ?? 0);
}

/** Why the hero can't use this skill now, or null if they can. `target` only matters for skills aimed at one enemy. */
export function skillError(game: GameData, c: Character, battle: BattlePhase, key: string, target: number): Message | null {
  const { budget, effects, enemies } = battle;
  const standing = (i: number) => (enemies[i]?.hp ?? 0) > 0;
  if (!skillsOf(game, c).includes(key)) return line("error.unknownSkill", "error");
  const { cost, target: aim } = lookup(game, "skills", key);
  if (cost === "passive" || cost === "reaction") return msg("error.skillPassive", { skill: ref("skill", key) }, "warn");
  if (skillUsesLeft(game, battle, key) === 0) return msg("error.skillSpent", { skill: ref("skill", key) }, "error");
  if (cost === "bonus" && !budget.bonus) return line("error.noBonus", "warn");
  if (aim === "enemy" && !standing(target)) return line("error.noTarget", "error");
  if (key === "second_wind" && c.hp >= maxHp(game, c.stats, c.level)) return line("inventory.hpFull", "warn");
  if (key === "hunters_mark" && effects.marked !== null && standing(effects.marked)) return line("error.alreadyMarked", "warn");
  if ((key === "hide" || key === "steady_aim") && effects.hidden) return line("error.alreadyHidden", "warn");
  if (key === "steady_aim" && budget.actions + budget.attacks <= 0) return line("error.nothingToAim", "warn");
  return null;
}
