import { isConditionImmune } from "../damage";
import { learnLevel, lookup, type GameData } from "../game-data";
import { line, msg, nameOf, ref } from "../messages";
import { knownEffects } from "../skills/utils";
import { heroModifier, mainBonus, maxHp } from "../stats";
import type { BattlePhase, Character, Condition, Dice, Message, Spell } from "../types";

/** Every spell of the hero's class, learned or not. */
export const classSpells = (game: GameData, c: Character): string[] =>
  Object.keys(game.spells).filter((k) => learnLevel(lookup(game, "spells", k), c.stats.id) !== undefined);

/** Spells the hero knows at their level. */
export const spellsOf = (game: GameData, c: Character): string[] =>
  classSpells(game, c).filter((k) => (learnLevel(lookup(game, "spells", k), c.stats.id) ?? 1) <= c.level);

/** Casters use MP; for everyone else it stays hidden. */
export const isCaster = (game: GameData, c: Character): boolean => classSpells(game, c).length > 0;

/** How many times cantrips have grown at this level. */
export const cantripSteps = ({ rules }: GameData, level: number): number => rules.cantripLevels.filter((from) => level >= from).length;

/** What each hit of a spell rolls for this hero, or the HP it heals. Null if it doesn't roll. */
export function spellDice(game: GameData, c: Character, key: string): Dice | null {
  const { heals, power = heals, cantrip, addsStat } = lookup(game, "spells", key);
  if (!power) return null;
  const more = cantrip === true ? cantripSteps(game, c.level) : 0;
  const bonus = knownEffects(game, c, "spellBonus").filter(({ effect }) => effect.spell === key).reduce((sum, { effect }) => sum + heroModifier(game, c, effect.stat), addsStat ? mainBonus(game, c) : 0);
  return { ...power, count: power.count + more, bonus: power.bonus + bonus };
}

/** How many times a spell hits for this hero. */
export function spellHits(game: GameData, c: Character, key: string): number {
  const { hits = 1, cantrip } = lookup(game, "spells", key);
  return hits + (cantrip === "hits" ? cantripSteps(game, c.level) : 0);
}

/** The MP it costs now: none for one that `repeats` while the hero keeps it up. */
export function spellCost(game: GameData, { effects }: Pick<BattlePhase, "effects">, key: string): number {
  const { cost, repeats } = lookup(game, "spells", key);
  return repeats && effects.concentration === key ? 0 : cost;
}

/** The condition a spell leaves: its `condition`, or its old `status`. */
export const spellCondition = (spell: Spell): Condition | undefined => spell.condition ?? spell.status;

/** Why the hero can't cast this now, or null if they can. `target` only matters for spells aimed at one enemy (not after a hit). */
export function spellError(game: GameData, c: Character, battle: BattlePhase, key: string, target: number): Message | null {
  if (!spellsOf(game, c).includes(key)) return line("error.unknownSpell", "error");
  const spell = lookup(game, "spells", key);
  const { target: aim, reaction, heals, hp, afterHit, marks, power } = spell;
  const { budget, effects, enemies } = battle;
  const cost = spellCost(game, battle, key);
  const bonusAction = spell.bonusAction || budget.quickened;
  // One that does damage leaves its condition on top: it is worth casting anyway.
  const condition = power ? undefined : spellCondition(spell);
  if (reaction) return line("error.reaction", "warn");
  if (effects.form) return msg("error.inForm", { form: ref("enemy", effects.form) }, "warn");
  if (bonusAction && !budget.bonus) return line("error.noBonus", "warn");
  if (!bonusAction && budget.actions <= 0) return line("error.noAction", "warn");
  if (cost > 0 && (budget.costly === "closed" || (budget.quickened && budget.costly))) return line("error.oneSpell", "warn");
  if (afterHit) {
    const { hit } = budget;
    if (!hit || (afterHit === "melee" && hit.ranged) || (enemies[hit.index]?.hp ?? 0) <= 0) return line("error.noHit", "warn");
  }
  if (marks && effects.concentration === key && effects.marked !== null && (enemies[effects.marked]?.hp ?? 0) > 0) return line("error.alreadyMarked", "warn");
  if (c.mp < cost) return msg("error.notEnoughMana", { cost }, "error");
  if (hp && c.hp <= hp) return msg("error.notEnoughHp", { cost: hp }, "error");
  if (heals && c.hp >= maxHp(game, c.stats, c.level)) return line("inventory.hpFull", "warn");
  // One that follows a hit goes at the enemy that was hit, whoever is named.
  const enemy = enemies[afterHit && budget.hit ? budget.hit.index : target];
  if (aim === "enemy" && !((enemy?.hp ?? 0) > 0)) return line("error.noTarget", "error");
  if (condition && aim === "enemy" && enemy && isConditionImmune(game, enemy, condition)) return msg("error.unshakable", { enemy: nameOf(enemy) }, "warn");
  if (condition && aim === "enemy" && enemy && (battle.effects.conditions[target] ?? []).includes(condition)) return msg("error.alreadyHas", { enemy: nameOf(enemy), condition }, "warn");
  return null;
}
