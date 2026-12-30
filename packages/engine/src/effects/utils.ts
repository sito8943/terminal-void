import { cantAttack, isForAttacksNow } from "../battle/conditions";
import { casterLevel } from "../challenge";
import { isConditionImmune } from "../damage";
import { lookup, type GameData } from "../game-data";
import { line, msg, nameOf } from "../messages";
import { heroModifier, maxHp, statModifier } from "../stats";
import type { BattlePhase, Character, Dice, DiceByLevel, Effect, Enemy, Message, TurnBudget } from "../types";
import { EFFECTS } from "./constants";
import type { AimTarget, EffectMoment, EffectOf, EffectTarget, EffectUser, SendsBack, Source } from "./types";

/** What a skill or a spell does. */
export const effectsOf = (game: GameData, { ref, id }: Source): readonly Effect[] => lookup(game, ref === "skill" ? "skills" : "spells", id).effects;

/** Who this effect is for. */
export const toOf = (effect: Effect): EffectTarget => ("to" in effect ? effect.to : undefined) ?? EFFECTS[effect.do].to[0];

/** The moment this effect happens. */
export function momentOf(effect: Effect): EffectMoment {
  const { when } = EFFECTS[effect.do];
  // The `when` of extra damage is a condition, not a moment.
  return ("when" in effect ? when.find((moment) => moment === effect.when) : undefined) ?? when[0];
}

export const isUsed = (effect: Effect): boolean => momentOf(effect) === "use";

/** Who the player has to choose among to use these: allies (themselves), enemies, both, or nobody. */
export function aimsOf(effects: readonly Effect[]): { ally: boolean; enemy: boolean } {
  const aims = effects.filter(isUsed).map(toOf);
  return { ally: aims.includes("ally"), enemy: aims.includes("enemy") };
}

/** Using them attacks an enemy, which a charmed one doesn't do: a roll to hit, a hit that always lands, or a mark. A save is no attack. */
export const isAttack = (effects: readonly Effect[]): boolean => effects.filter(isUsed).some((effect) => effect.do === "mark" || (effect.do === "damage" && effect.save === undefined));

/** What the hero aims at: themselves, or the enemies at these positions (one per hit). */
export type Aim = "hero" | readonly number[];

/** Who this effect reaches when it is used: positions of enemies, -1 for its user, nobody when it is for others than the ones aimed at. */
export function reach(effect: Effect, enemies: readonly Enemy[], aim: Aim): readonly number[] {
  const standing = enemies.flatMap(({ hp }, index) => (hp > 0 ? [index] : []));
  switch (toOf(effect)) {
    case "self":
      return [-1];
    case "ally":
      return aim === "hero" ? [-1] : [];
    case "enemy":
      return aim === "hero" ? [] : standing.filter((index) => index === aim[0]);
    case "enemies":
      return standing.slice(0, "maxTargets" in effect ? effect.maxTargets : undefined);
  }
}

export const heroUser = (game: GameData, c: Character): EffectUser => ({ level: c.level, modifier: (stat) => heroModifier(game, c, stat) });

export const enemyUser = (enemy: Enemy): EffectUser => ({ level: casterLevel(enemy), modifier: (stat) => statModifier(enemy.stats?.[stat] ?? 10) });

const NO_DICE: Dice = { count: 0, sides: 0, bonus: 0 };

/** The dice of this level: the last ones of `byLevel` it reaches, or the first ones. */
const diceAt = (dice: Dice, byLevel: DiceByLevel | undefined, level: number): Dice =>
  Object.entries(byLevel ?? {}).toSorted(([a], [b]) => Number(a) - Number(b)).reduce((now, [from, next]) => (level >= Number(from) ? next : now), dice);

/** The attacks the hero has left this turn, but for the ones an action not started yet would give. */
export const attacksLeft = ({ actions, attacks, unarmed }: TurnBudget): number => actions + attacks + (unarmed?.count ?? 0);

/** The beast (an id of `enemies`) a `shapeshift` gives at this level. */
export const formAt = ({ forms }: EffectOf<"shapeshift">, level: number): string | undefined =>
  Object.entries(forms).toSorted(([a], [b]) => Number(a) - Number(b)).reduce<string | undefined>((now, [from, form]) => (level >= Number(from) ? form : now), undefined);

/** What an effect rolls for its user, or null for the ones that don't roll. */
export function effectDice(effect: Effect, { level, modifier }: EffectUser): Dice | null {
  switch (effect.do) {
    case "heal": {
      const { dice = NO_DICE, perLevel = 0, stat, points, share } = effect;
      return points || share !== undefined ? null : { ...dice, bonus: dice.bonus + perLevel * level + (stat === undefined ? 0 : modifier(stat)) };
    }
    case "damage": {
      const own = diceAt(effect.dice, effect.byLevel, level);
      return { ...own, bonus: own.bonus + (effect.perLevel ?? 0) * level + (effect.stat === undefined ? 0 : modifier(effect.stat)) };
    }
    case "reduceHit":
      return { ...effect.dice, bonus: effect.dice.bonus + (effect.perLevel ?? 0) * level + (effect.stat === undefined ? 0 : modifier(effect.stat)) };
    case "extraDamage": {
      const more = effect.moreDieEvery ? Math.floor((level - 1) / effect.moreDieEvery) : 0;
      return { ...effect.dice, count: effect.dice.count + more };
    }
    case "cutRoll":
    case "inspire":
      return diceAt(effect.dice, effect.byLevel, level);
    case "moreAttacks":
      return effect.damage ? diceAt(effect.damage, effect.byLevel, level) : null;
    default:
      return null;
  }
}

/** What a hit sent back does. */
export const sentBackDice = ({ dice, byLevel, stat }: SendsBack, { level, modifier }: EffectUser): Dice => {
  const own = diceAt(dice, byLevel, level);
  return { ...own, bonus: own.bonus + (stat === undefined ? 0 : modifier(stat)) };
};

/** The most HP a healing block brings its user to. */
export const healLimit = ({ upTo = 1 }: EffectOf<"heal">, most: number): number => Math.floor(most * upTo);

/** Why this effect would do nothing now, or null. */
export function wasted(game: GameData, c: Character, { budget, effects, enemies }: Pick<BattlePhase, "budget" | "effects" | "enemies">, effect: Effect, target = -1): Message | null {
  switch (effect.do) {
    case "heal":
      if (c.hp >= maxHp(game, c.stats, c.level)) return line("inventory.hpFull", "warn");
      return c.hp >= healLimit(effect, maxHp(game, c.stats, c.level)) ? msg("error.notHurtEnough", { hp: healLimit(effect, maxHp(game, c.stats, c.level)) }, "warn") : null;
    case "inspire":
      return effects.inspired ? line("error.alreadyInspired", "warn") : null;
    case "quicken":
      if (budget.quickened) return line("error.alreadyQuick", "warn");
      if (!budget.bonus) return line("error.noBonus", "warn");
      return budget.costly ? line("error.oneSpell", "warn") : null;
    case "markEnemy":
      return effects.marked !== null && (enemies[effects.marked]?.hp ?? 0) > 0 ? line("error.alreadyMarked", "warn") : null;
    case "conceal":
      return effects.hidden ? line("error.alreadyHidden", "warn") : null;
    case "condition": {
      const enemy = enemies[target];
      if (!enemy) return null;
      if (isConditionImmune(game, enemy, effect.condition)) return msg("error.unshakable", { enemy: nameOf(enemy) }, "warn");
      return (effects.conditions[target] ?? []).includes(effect.condition) ? msg("error.alreadyHas", { enemy: nameOf(enemy), condition: effect.condition }, "warn") : null;
    }
    case "shove":
      if (enemies[target]?.conditionImmunities?.includes(effect.condition)) return line("error.conditionImmune", "warn");
      return (effects.conditions[target] ?? []).includes(effect.condition) ? line("error.alreadyProne", "warn") : null;
    case "gainCondition":
      if (effects.heroConditions.includes(effect.condition)) return msg("error.alreadyHas", { enemy: c.name, condition: effect.condition }, "warn");
      return attacksLeft(budget) <= 0 && isForAttacksNow(game, effect.condition) ? line("error.noAttackLeft", "warn") : null;
    case "moreAttacks": {
      const condition = cantAttack(game, effects.heroConditions);
      return condition === undefined ? null : msg("error.cantAttack", { condition }, "warn");
    }
    case "aim":
      if (effects.hidden) return line("error.alreadyHidden", "warn");
      return attacksLeft(budget) <= 0 ? line("error.nothingToAim", "warn") : null;
    default:
      return null;
  }
}

/** Why the hero can't aim these effects there, or null: nobody it can be for, or nothing they do would work. */
export function aimError(game: GameData, c: Character, battle: BattlePhase, effects: readonly Effect[], target: AimTarget): Message | null {
  const { ally, enemy } = aimsOf(effects);
  const isAimed = target === "hero" ? ally : enemy && (battle.enemies[target]?.hp ?? 0) > 0;
  if ((ally || enemy) && !isAimed) return line("error.noTarget", "error");
  const aim = target === "hero" ? target : [target];
  const errors = effects.filter(isUsed).flatMap((effect) => reach(effect, battle.enemies, aim).map((index) => wasted(game, c, battle, effect, index)));
  return errors.every((e) => e !== null) ? (errors[0] ?? null) : null;
}
