import { SPELL_KEYS, SPELLS, type SpellKey } from "../data";
import type { Character, Dice, Spell } from "../types";

/** Spells the hero knows (from their class). */
export const spellsOf = (c: Character): SpellKey[] => SPELL_KEYS.filter((k) => SPELLS[k].class === c.stats.id);

/** Casters use MP; for everyone else it stays hidden. */
export const isCaster = (c: Character): boolean => spellsOf(c).length > 0;

/** What a spell rolls for this hero: its power, plus their level and weapon. */
export function spellDice(c: Character, key: SpellKey): Dice {
  const { power, powerPerLevel }: Spell = SPELLS[key];
  return { ...power, bonus: power.bonus + powerPerLevel * (c.level - 1) + (c.weapon.spellPower ?? 0) };
}
