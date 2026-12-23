import type { GameData } from "../game-data";
import { msg, ref } from "../messages";
import { skillsOf } from "../skills";
import { spellsOf } from "../spells";
import { maxHp, maxMp } from "../stats";
import type { Character, ClassStats, Message } from "../types";

/** What to tell the player when XP took the hero from `before` to `after`: the new level and what they learned. */
export function levelUpMessages(game: GameData, before: Character, after: Character): Message[] {
  if (after.level <= before.level) return [];
  const gained = (max: (game: GameData, stats: ClassStats, level: number) => number) =>
    max(game, after.stats, after.level) - max(game, before.stats, before.level);
  const skills = skillsOf(game, before);
  const spells = spellsOf(game, before);
  return [
    msg("battle.levelUp", { level: after.level, hp: gained(maxHp), mp: gained(maxMp) }, "good"),
    ...skillsOf(game, after).filter((k) => !skills.includes(k)).map((k) => msg("battle.skill.learned", { skill: ref("skill", k) }, "good")),
    ...spellsOf(game, after).filter((k) => !spells.includes(k)).map((k) => msg("battle.spell.learned", { spell: ref("spell", k) }, "good")),
  ];
}
