// Numbers that depend on class, level and weapon. Formulas from the D&D SRD 5.2.1.

import { casterLevel } from "./challenge";
import type { GameData } from "./game-data";
import type { Character, ClassStats, Enemy, SaveKey } from "./types";

/** Value of the last [from this level, value] the level reaches. */
const atLevel = (table: readonly (readonly [number, number])[], level: number): number =>
  table.reduce((value, [from, v]) => (level >= from ? v : value), 0);

/** XP to go from this level to the next; Infinity at the last one. */
export function xpToNextLevel({ rules }: GameData, level: number): number {
  const next = rules.xpTable[level];
  return level >= rules.maxLevel || next === undefined ? Infinity : Math.round((next - (rules.xpTable[level - 1] ?? 0)) * rules.xpShare);
}

/** The whole hit die at level 1, its average (rounded up) on each later level, plus the Constitution bonus and `hpPerLevel` every time. */
export const maxHp = ({ rules }: GameData, s: ClassStats, level: number): number =>
  s.hitDie + rules.conBonus + (level - 1) * (s.hitDie / 2 + 1 + rules.conBonus) + level * (s.hpPerLevel ?? 0);

/** Only for classes that have spells: nothing else uses MP. */
export const maxMp = ({ rules, spells }: GameData, s: ClassStats, level: number): number =>
  Object.values(spells).some((spell) => spell.class === s.id) ? (rules.mpTable[Math.min(level, rules.maxLevel) - 1] ?? 0) + level * (s.mpPerLevel ?? 0) : 0;

/** A score with nothing written is the average one. */
const AVERAGE_SCORE = 10;

/** What a score adds to rolls, as in D&D: 10–11 add nothing, each 2 more add 1, each 2 less take 1. */
export const statModifier = (score: number): number => Math.floor((score - AVERAGE_SCORE) / 2);

/** Increases stop raising a score at this, as in D&D. */
const MAX_INCREASED_SCORE = 20;
/** What each increase adds to the main stat. */
const INCREASE = 2;

/** The hero's score in a stat: the class's, the race's bonus and, for the main stat, the increases of the levels reached. */
export function statScore({ rules }: GameData, c: Character, stat: string): number {
  const score = c.stats.stats?.[stat] ?? AVERAGE_SCORE;
  if (stat !== c.stats.mainStat) return score;
  const increases = (rules.statIncreases ?? []).filter((level) => c.level >= level).length;
  return Math.max(score, Math.min(score + increases * INCREASE, MAX_INCREASED_SCORE));
}

/** The hero's scores in every stat of the game, in its order. */
export const statScores = (game: GameData, c: Character): { stat: string; score: number; modifier: number }[] =>
  Object.keys(game.stats ?? {}).map((stat) => {
    const score = statScore(game, c, stat);
    return { stat, score, modifier: statModifier(score) };
  });

/** In a game without stats, what stands in for the main stat's modifier. */
export const abilityBonus = (game: GameData, level: number): number => atLevel(game.rules.abilityBonus ?? [], level);

/** The modifier of the class's main stat: added to weapon attacks, their damage and spells. */
export const mainBonus = (game: GameData, c: Character): number =>
  game.stats ? statModifier(statScore(game, c, c.stats.mainStat ?? "")) : abilityBonus(game, c.level);

export const proficiency = (game: GameData, level: number): number => atLevel(game.rules.proficiency, level);

/** Added to the d20 of weapon attacks. */
export const attackBonus = (game: GameData, c: Character): number =>
  proficiency(game, c.level) + mainBonus(game, c) + (c.stats.attackBonus ?? 0) + (c.weapon.bonus ?? 0);

/** Added to the weapon's damage dice. */
export const damageBonus = (game: GameData, c: Character): number => mainBonus(game, c) + (c.weapon.bonus ?? 0);

export const armorClass = (c: Character): number => atLevel(c.stats.armor, c.level);

/** Added to the d20 of spell attacks. */
export const spellAttack = (game: GameData, c: Character): number => proficiency(game, c.level) + mainBonus(game, c) + (c.weapon.spellBonus ?? 0);

/** What enemies must roll to save from the hero's spells. */
export const spellDc = (game: GameData, c: Character): number => game.rules.spellDcBase + spellAttack(game, c);

/** Lowest d20 that crits with this weapon, before skills. */
export const weaponCrit = (game: GameData, c: Character): number => c.weapon.crit ?? game.rules.critRoll;

/** How many dice grow "every two levels": 1 at levels 1–2, 2 at 3–4… */
export const halfLevel = (level: number): number => Math.ceil(level / 2);

/**
 * The hero's bonus to a save against an enemy's spell: the modifier of that stat, plus proficiency in the saves the class is good at
 * (D&D). In a game without stats, the class's ability bonus stands in for the modifier.
 */
export const heroSave = (game: GameData, c: Character, key: SaveKey): number =>
  (game.stats ? statModifier(statScore(game, c, key)) : abilityBonus(game, c.level)) + (c.stats.saves?.includes(key) ? proficiency(game, c.level) : 0);

/** An enemy's bonus to a save: the modifier of that stat, plus the proficiency of its challenge rating in the saves it is good at. */
export const enemySave = (game: GameData, enemy: Enemy, key: SaveKey): number =>
  statModifier(enemy.stats?.[key] ?? AVERAGE_SCORE) + (enemy.saves?.includes(key) ? proficiency(game, casterLevel(enemy)) : 0);

/** What the hero's save has to reach against this enemy's spells. */
export const enemySpellDc = (game: GameData, enemy: Enemy): number => enemy.spellDc ?? game.rules.spellDcBase + enemy.attack.bonus;
