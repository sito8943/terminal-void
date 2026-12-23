import { CANTRIP_LEVELS, SPELL_KEYS, SPELLS, type SpellKey } from "../data";
import { line, msg, nameOf } from "../messages";
import type { BattlePhase, Character, Dice, Message, Spell } from "../types";

/** Every spell of the hero's class, learned or not. */
export const classSpells = (c: Character): SpellKey[] => SPELL_KEYS.filter((k) => SPELLS[k].class === c.stats.id);

/** Spells the hero knows at their level. */
export const spellsOf = (c: Character): SpellKey[] => classSpells(c).filter((k) => SPELLS[k].level <= c.level);

/** Casters use MP; for everyone else it stays hidden. */
export const isCaster = (c: Character): boolean => classSpells(c).length > 0;

/** What each hit of a spell rolls for this hero. Null if it doesn't roll. */
export function spellDice(c: Character, key: SpellKey): Dice | null {
  const { power, cantrip }: Spell = SPELLS[key];
  if (!power || !cantrip) return power ?? null;
  return { ...power, count: power.count + CANTRIP_LEVELS.filter((level) => c.level >= level).length };
}

/** Why the hero can't cast this now, or null if they can. `target` only matters for spells aimed at one enemy. */
export function spellError(c: Character, battle: BattlePhase, key: SpellKey, target: number): Message | null {
  if (!spellsOf(c).includes(key)) return line("error.unknownSpell", "error");
  const { cost, target: aim, reaction }: Spell = SPELLS[key];
  if (reaction) return line("error.reaction", "warn");
  if (battle.budget.actions <= 0) return line("error.noAction", "warn");
  if (c.mp < cost) return msg("error.notEnoughMana", { cost }, "error");
  const enemy = battle.enemies[target];
  if (aim === "enemy" && !((enemy?.hp ?? 0) > 0)) return line("error.noTarget", "error");
  if (key === "sleep" && enemy?.sleepless) return msg("error.unshakable", { enemy: nameOf(enemy) }, "warn");
  if (key === "sleep" && battle.effects.asleep[target]) return line("error.alreadyAsleep", "warn");
  return null;
}
