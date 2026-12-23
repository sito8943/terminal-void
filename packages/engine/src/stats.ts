// Numbers that depend on class, level and weapon. Formulas from the D&D SRD 5.2.1.

import { ABILITY_BONUS, CON_BONUS, CRIT_ROLL, MAX_LEVEL, MP_TABLE, PROFICIENCY, SPELL_DC_BASE, XP_SHARE, XP_TABLE } from "./data";
import type { Character, ClassStats } from "./types";

/** Value of the last [from this level, value] the level reaches. */
const atLevel = (table: readonly (readonly [number, number])[], level: number): number =>
  table.reduce((value, [from, v]) => (level >= from ? v : value), 0);

/** XP to go from this level to the next; Infinity at the last one. */
export function xpToNextLevel(level: number): number {
  const next = XP_TABLE[level];
  return level >= MAX_LEVEL || next === undefined ? Infinity : Math.round((next - (XP_TABLE[level - 1] ?? 0)) * XP_SHARE);
}

/** The whole hit die at level 1, its average (rounded up) on each later level, plus CON_BONUS every time. */
export const maxHp = (s: ClassStats, level: number): number =>
  s.hitDie + CON_BONUS + (level - 1) * (s.hitDie / 2 + 1 + CON_BONUS);

export const maxMp = (s: ClassStats, level: number): number => (s.caster ? (MP_TABLE[Math.min(level, MAX_LEVEL) - 1] ?? 0) : 0);

export const abilityBonus = (level: number): number => atLevel(ABILITY_BONUS, level);

export const proficiency = (level: number): number => atLevel(PROFICIENCY, level);

/** Added to the d20 of weapon attacks. */
export const attackBonus = (c: Character): number =>
  proficiency(c.level) + abilityBonus(c.level) + (c.stats.attackBonus ?? 0) + (c.weapon.bonus ?? 0);

/** Added to the weapon's damage dice. */
export const damageBonus = (c: Character): number => abilityBonus(c.level) + (c.weapon.bonus ?? 0);

export const armorClass = (c: Character): number => atLevel(c.stats.armor, c.level);

/** Added to the d20 of spell attacks. */
export const spellAttack = (c: Character): number => proficiency(c.level) + abilityBonus(c.level) + (c.weapon.spellBonus ?? 0);

/** What enemies must roll to save from the hero's spells. */
export const spellDc = (c: Character): number => SPELL_DC_BASE + spellAttack(c);

/** Lowest d20 that crits with this weapon, before skills. */
export const weaponCrit = (c: Character): number => c.weapon.crit ?? CRIT_ROLL;

/** How many dice grow "every two levels": 1 at levels 1–2, 2 at 3–4… */
export const halfLevel = (level: number): number => Math.ceil(level / 2);
