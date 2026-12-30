import { aimError, aimsOf, effectDice, heroUser } from "../effects/utils";
import type { AimTarget, Effect } from "../effects/types";
import { learnLevel, lookup, type GameData } from "../game-data";
import { line, msg, ref } from "../messages";
import { knownEffects } from "../skills/utils";
import type { BattlePhase, Character, Dice, Message, Spell } from "../types";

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

/** What an effect of a spell rolls for this hero, grown with their level. Null if it doesn't roll. */
export function spellPower(game: GameData, c: Character, key: string, effect: Effect): Dice | null {
  const power = effectDice(effect, heroUser(game, c));
  if (!power) return null;
  const more = lookup(game, "spells", key).cantrip === true ? cantripSteps(game, c.level) : 0;
  const bonus = effect.do === "damage" ? knownEffects(game, c, "damage.hit").filter((known) => known.effect.spell === key).reduce((sum, known) => sum + (effectDice(known.effect, heroUser(game, c))?.bonus ?? 0), 0) : 0;
  return { ...power, count: power.count + more, bonus: power.bonus + bonus };
}

/** What a spell rolls for this hero (its first effect that rolls), or null. */
export const spellDice = (game: GameData, c: Character, key: string): Dice | null =>
  lookup(game, "spells", key).effects.map((effect) => spellPower(game, c, key, effect)).find((dice) => dice !== null) ?? null;

/** How many times an effect of a spell hits, cast at this level. */
export const hitsAt = (game: GameData, { cantrip }: Pick<Spell, "cantrip">, effect: Effect, level: number): number =>
  ("hits" in effect ? (effect.hits ?? 1) : 1) + (cantrip === "hits" ? cantripSteps(game, level) : 0);

/** How many times a spell hits for this hero: each one can have its own target. */
export function spellHits(game: GameData, c: Character, key: string): number {
  const spell = lookup(game, "spells", key);
  return Math.max(1, ...spell.effects.filter((effect) => effect.do === "damage" && !("save" in effect && effect.save !== undefined)).map((effect) => hitsAt(game, spell, effect, c.level)));
}

/** Who its caster has to choose among to cast this spell: allies (themselves), enemies, both, or nobody. */
export const spellAims = (game: GameData, key: string): { ally: boolean; enemy: boolean } => aimsOf(lookup(game, "spells", key).effects);

/** The MP it costs now: none for one that `repeats` while the hero keeps it up. */
export function spellCost(game: GameData, { effects }: Pick<BattlePhase, "effects">, key: string): number {
  const { cost, repeats } = lookup(game, "spells", key);
  return repeats && effects.concentration === key ? 0 : cost;
}

/** Why the hero can't cast this now, or null if they can. `target` only matters for spells with something to aim (see spellAims), and not after a hit. */
export function spellError(game: GameData, c: Character, battle: BattlePhase, key: string, target: AimTarget): Message | null {
  if (!spellsOf(game, c).includes(key)) return line("error.unknownSpell", "error");
  const spell = lookup(game, "spells", key);
  const { reaction, hp, afterHit } = spell;
  const { budget, effects, enemies } = battle;
  const cost = spellCost(game, battle, key);
  const bonusAction = spell.bonusAction || budget.quickened;
  if (reaction) return line("error.reaction", "warn");
  if (effects.form) return msg("error.inForm", { form: ref("enemy", effects.form) }, "warn");
  if (bonusAction && !budget.bonus) return line("error.noBonus", "warn");
  if (!bonusAction && budget.actions <= 0) return line("error.noAction", "warn");
  if (cost > 0 && (budget.costly === "closed" || (budget.quickened && budget.costly))) return line("error.oneSpell", "warn");
  if (afterHit) {
    const { hit } = budget;
    if (!hit || (afterHit === "melee" && hit.ranged) || (enemies[hit.index]?.hp ?? 0) <= 0) return line("error.noHit", "warn");
  }
  const isUp = effects.concentration === key && effects.marked !== null && (enemies[effects.marked]?.hp ?? 0) > 0;
  if (isUp && spell.effects.some((effect) => effect.do === "mark")) return line("error.alreadyMarked", "warn");
  if (c.mp < cost) return msg("error.notEnoughMana", { cost }, "error");
  if (hp && c.hp <= hp) return msg("error.notEnoughHp", { cost: hp }, "error");
  // One that follows a hit goes at the enemy that was hit, whoever is named.
  return aimError(game, c, battle, { ref: "spell", id: key }, afterHit && budget.hit ? budget.hit.index : target);
}
