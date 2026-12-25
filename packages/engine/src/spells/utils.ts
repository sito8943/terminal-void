import { isSleepless } from "../damage";
import { learnLevel, lookup, type GameData } from "../game-data";
import { line, msg, nameOf } from "../messages";
import type { BattlePhase, Character, Dice, Enemy, Message, Status } from "../types";

/** Every spell of the hero's class, learned or not. */
export const classSpells = (game: GameData, c: Character): string[] =>
  Object.keys(game.spells).filter((k) => learnLevel(lookup(game, "spells", k), c.stats.id) !== undefined);

/** Spells the hero knows at their level. */
export const spellsOf = (game: GameData, c: Character): string[] =>
  classSpells(game, c).filter((k) => (learnLevel(lookup(game, "spells", k), c.stats.id) ?? 1) <= c.level);

/** Casters use MP; for everyone else it stays hidden. */
export const isCaster = (game: GameData, c: Character): boolean => classSpells(game, c).length > 0;

/** What each hit of a spell rolls for this hero. Null if it doesn't roll. */
export function spellDice(game: GameData, c: Character, key: string): Dice | null {
  const { power, cantrip } = lookup(game, "spells", key);
  if (!power || !cantrip) return power ?? null;
  return { ...power, count: power.count + game.rules.cantripLevels.filter((level) => c.level >= level).length };
}

/** Enemies a status never works on. */
const isImmune = (game: GameData, enemy: Enemy, status: Status): boolean => status === "asleep" && isSleepless(game, enemy);

/** Why the hero can't cast this now, or null if they can. `target` only matters for spells aimed at one enemy. */
export function spellError(game: GameData, c: Character, battle: BattlePhase, key: string, target: number): Message | null {
  if (!spellsOf(game, c).includes(key)) return line("error.unknownSpell", "error");
  const { cost, target: aim, reaction, status, hp } = lookup(game, "spells", key);
  if (reaction) return line("error.reaction", "warn");
  if (battle.budget.actions <= 0) return line("error.noAction", "warn");
  if (c.mp < cost) return msg("error.notEnoughMana", { cost }, "error");
  if (hp && c.hp <= hp) return msg("error.notEnoughHp", { cost: hp }, "error");
  const enemy = battle.enemies[target];
  if (aim === "enemy" && !((enemy?.hp ?? 0) > 0)) return line("error.noTarget", "error");
  if (status && aim === "enemy" && enemy && isImmune(game, enemy, status)) return msg("error.unshakable", { enemy: nameOf(enemy) }, "warn");
  if (status === "asleep" && aim === "enemy" && battle.effects.asleep[target]) return line("error.alreadyAsleep", "warn");
  return null;
}
