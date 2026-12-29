import { isConditionImmune } from "../damage";
import { learnLevel, lookup, type GameData } from "../game-data";
import { line, msg, nameOf } from "../messages";
import { maxHp } from "../stats";
import type { BattlePhase, Character, Condition, Dice, Message, Spell } from "../types";

/** Every spell of the hero's class, learned or not. */
export const classSpells = (game: GameData, c: Character): string[] =>
  Object.keys(game.spells).filter((k) => learnLevel(lookup(game, "spells", k), c.stats.id) !== undefined);

/** Spells the hero knows at their level. */
export const spellsOf = (game: GameData, c: Character): string[] =>
  classSpells(game, c).filter((k) => (learnLevel(lookup(game, "spells", k), c.stats.id) ?? 1) <= c.level);

/** Casters use MP; for everyone else it stays hidden. */
export const isCaster = (game: GameData, c: Character): boolean => classSpells(game, c).length > 0;

/** What each hit of a spell rolls for this hero, or the HP it heals. Null if it doesn't roll. */
export function spellDice(game: GameData, c: Character, key: string): Dice | null {
  const { heals, power = heals, cantrip } = lookup(game, "spells", key);
  if (!power || !cantrip) return power ?? null;
  return { ...power, count: power.count + game.rules.cantripLevels.filter((level) => c.level >= level).length };
}

/** The condition a spell leaves: its `condition`, or its old `status`. */
export const spellCondition = (spell: Spell): Condition | undefined => spell.condition ?? spell.status;

/** Why the hero can't cast this now, or null if they can. `target` only matters for spells aimed at one enemy. */
export function spellError(game: GameData, c: Character, battle: BattlePhase, key: string, target: number): Message | null {
  if (!spellsOf(game, c).includes(key)) return line("error.unknownSpell", "error");
  const spell = lookup(game, "spells", key);
  const { cost, target: aim, reaction, bonusAction, heals, hp } = spell;
  const condition = spellCondition(spell);
  if (reaction) return line("error.reaction", "warn");
  if (bonusAction && !battle.budget.bonus) return line("error.noBonus", "warn");
  if (!bonusAction && battle.budget.actions <= 0) return line("error.noAction", "warn");
  if (c.mp < cost) return msg("error.notEnoughMana", { cost }, "error");
  if (hp && c.hp <= hp) return msg("error.notEnoughHp", { cost: hp }, "error");
  if (heals && c.hp >= maxHp(game, c.stats, c.level)) return line("inventory.hpFull", "warn");
  const enemy = battle.enemies[target];
  if (aim === "enemy" && !((enemy?.hp ?? 0) > 0)) return line("error.noTarget", "error");
  if (condition && aim === "enemy" && enemy && isConditionImmune(game, enemy, condition)) return msg("error.unshakable", { enemy: nameOf(enemy) }, "warn");
  if (condition && aim === "enemy" && enemy && (battle.effects.conditions[target] ?? []).includes(condition)) return msg("error.alreadyHas", { enemy: nameOf(enemy), condition }, "warn");
  return null;
}
