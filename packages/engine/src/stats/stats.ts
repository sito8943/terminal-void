// Numbers that depend on class, level and weapon. Formulas from the D&D SRD 5.2.1.

import { casterLevel } from "../challenge";
import { isPassive } from "../effects/moments";
import type { OwnArmor } from "../effects/types";
import { learnLevel, type GameData, type StatRole } from "../game-data";
import type { Character, ClassStats, Enemy, SaveKey } from "../types";

/** Value of the last [from this level, value] the level reaches. */
const atLevel = (table: readonly (readonly [number, number])[], level: number): number =>
  table.reduce((value, [from, v]) => (level >= from ? v : value), 0);

/** XP to go from this level to the next; Infinity at the last one. */
export function xpToNextLevel({ rules }: GameData, level: number): number {
  const next = rules.xpTable[level];
  return level >= rules.maxLevel || next === undefined ? Infinity : Math.round((next - (rules.xpTable[level - 1] ?? 0)) * rules.xpShare);
}

/** The whole hit die at level 1, its average (rounded up) on each later level, plus the Constitution bonus and `hpPerLevel` every time. */
export const maxHp = (game: GameData, s: ClassStats, level: number): number =>
  s.hitDie + hpBonus(game, s, level) + (level - 1) * (s.hitDie / 2 + 1 + hpBonus(game, s, level)) + level * (s.hpPerLevel ?? 0);

/** Only for classes that have spells: nothing else uses MP. */
export const maxMp = ({ rules, spells }: GameData, s: ClassStats, level: number): number =>
  Object.values(spells).some((spell) => learnLevel(spell, s.id) !== undefined) ? (rules.mpTable[Math.min(level, rules.maxLevel) - 1] ?? 0) + level * (s.mpPerLevel ?? 0) : 0;

/** A score with nothing written is the average one. */
const AVERAGE_SCORE = 10;

/** What a score adds to rolls, as in D&D: 10–11 add nothing, each 2 more add 1, each 2 less take 1. */
export const statModifier = (score: number): number => Math.floor((score - AVERAGE_SCORE) / 2);

/** Increases stop raising a score at this, as in D&D. */
const MAX_INCREASED_SCORE = 20;
/** What each increase adds to the main stat. */
const INCREASE = 2;

/** A score of class stats (with the race) at a level: the main stat has the increases of the levels reached. */
function scoreAt({ rules }: GameData, s: ClassStats, level: number, stat: string): number {
  const score = s.stats?.[stat] ?? AVERAGE_SCORE;
  if (stat !== s.mainStat) return score;
  const increases = (rules.statIncreases ?? []).filter((at) => level >= at).length;
  return Math.max(score, Math.min(score + increases * INCREASE, MAX_INCREASED_SCORE));
}

/** The hero's score in a stat: the class's, the race's bonus and, for the main stat, the increases of the levels reached. */
export const statScore = (game: GameData, c: Character, stat: string): number => scoreAt(game, c.stats, c.level, stat);

/** The modifier of the stat the rules give a role (`statFor`), or undefined in a game without one for it. */
function roleModifier(game: GameData, s: ClassStats, level: number, role: StatRole): number | undefined {
  const stat = game.stats && game.rules.statFor?.[role];
  return stat === undefined ? undefined : statModifier(scoreAt(game, s, level, stat));
}

/** Added to each level's HP: the modifier of `statFor.hp` (CON), or `rules.conBonus` in a game without it. */
export const hpBonus = (game: GameData, s: ClassStats, level: number): number => roleModifier(game, s, level, "hp") ?? game.rules.conBonus ?? 0;

/** The hero's d20 bonus for who goes first: the modifier of `statFor.initiative` (DEX), plus what the class and race add. */
export const heroInitiative = (game: GameData, c: Character): number => (roleModifier(game, c.stats, c.level, "initiative") ?? 0) + (c.stats.initiative ?? 0);

/** An enemy's: its own `initiative`, or the modifier of its `statFor.initiative` score. */
export function enemyInitiative(game: GameData, enemy: Enemy): number {
  if (enemy.initiative !== undefined) return enemy.initiative;
  const stat = game.stats && game.rules.statFor?.initiative;
  return stat === undefined ? 0 : statModifier(enemy.stats?.[stat] ?? AVERAGE_SCORE);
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

/** In a `stat` of an effect: the main stat of the hero's class, whichever it is. */
export const MAIN_STAT = "main";

/** The modifier of one of the hero's stats, or of their class's main one. */
export const heroModifier = (game: GameData, c: Character, stat: string): number => (stat === MAIN_STAT ? mainBonus(game, c) : statModifier(statScore(game, c, stat)));

/** The `armor` of the skills the hero knows. */
const ownArmor = (game: GameData, c: Character): OwnArmor[] =>
  Object.values(game.skills)
    .filter((skill) => c.level >= (learnLevel(skill, c.stats.id) ?? Infinity))
    .flatMap(({ effects }) => effects.flatMap((effect) => (isPassive(effect, "armor.always") ? [effect] : [])));

/**
 * The class's armor at the level, plus the modifier of `statFor.armor` (DEX) up to the class's `armorStatMax` (heavy armor: 0); or
 * the `base` of an `armor` skill plus its `stats`, if it is better. The `ac` of those skills comes on top.
 */
export function armorClass(game: GameData, c: Character): number {
  const bonus = roleModifier(game, c.stats, c.level, "armor") ?? 0;
  const own = ownArmor(game, c);
  const bases = own.flatMap(({ base, stats = [] }) => (base === undefined ? [] : [stats.reduce((sum, stat) => sum + heroModifier(game, c, stat), base)]));
  return Math.max(atLevel(c.stats.armor, c.level) + Math.min(bonus, c.stats.armorStatMax ?? Infinity), ...bases) + own.reduce((sum, { ac = 0 }) => sum + ac, 0);
}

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
