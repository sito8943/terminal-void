import { SPELL_KEYS, SPELLS, type SpellKey } from "../data";
import { line, msg, nameOf } from "../messages";
import { maxHp } from "../stats";
import type { BattlePhase, Character, Dice, Message, Spell } from "../types";

/** Every spell of the hero's class, learned or not. */
export const classSpells = (c: Character): SpellKey[] => SPELL_KEYS.filter((k) => SPELLS[k].class === c.stats.id);

/** Spells the hero knows at their level. */
export const spellsOf = (c: Character): SpellKey[] => classSpells(c).filter((k) => SPELLS[k].level <= c.level);

/** Casters use MP; for everyone else it stays hidden. */
export const isCaster = (c: Character): boolean => classSpells(c).length > 0;

/** What a spell rolls (per hit) for this hero: its power, plus their level and weapon. Null if it doesn't roll. */
export function spellDice(c: Character, key: SpellKey): Dice | null {
  const { power, powerPerLevel = 0, hits = 1 }: Spell = SPELLS[key];
  if (!power) return null;
  const growth = powerPerLevel * (c.level - 1) + (c.weapon.spellPower ?? 0);
  return { ...power, bonus: power.bonus + Math.floor(growth / hits) };
}

/** Why the hero can't cast this now, or null if they can. `target` only matters for spells aimed at one enemy. */
export function spellError(c: Character, battle: BattlePhase, key: SpellKey, target: number): Message | null {
  if (!spellsOf(c).includes(key)) return line("error.unknownSpell", "error");
  const { cost, target: aim } = SPELLS[key];
  if (c.mp < cost) return msg("error.notEnoughMana", { cost }, "error");
  if (aim === "enemy" && !((battle.enemies[target]?.hp ?? 0) > 0)) return line("error.noTarget", "error");
  if (key === "mend" && c.hp >= maxHp(c.stats, c.level)) return line("inventory.hpFull", "warn");
  if (key === "shield" && battle.effects.shielded) return line("error.alreadyShielded", "warn");
  const enemy = battle.enemies[target];
  if (key === "sleep" && enemy?.boss) return msg("error.unshakable", { enemy: nameOf(enemy) }, "warn");
  if (key === "sleep" && battle.effects.asleep[target]) return line("error.alreadyAsleep", "warn");
  return null;
}
