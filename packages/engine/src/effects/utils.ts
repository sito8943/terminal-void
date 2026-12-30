import { canRun, cantAttack, isForAttacksNow } from "../battle/conditions";
import { casterLevel } from "../challenge";
import { isConditionImmune } from "../damage";
import { lookup, type GameData } from "../game-data";
import { line, msg, nameOf } from "../messages";
import { heroModifier, maxHp, statModifier } from "../stats";
import type { BattlePhase, Character, Dice, DiceByLevel, Effect, Enemy, Message, TurnBudget } from "../types";
import { conditionsLeft, isUsed, ruleOf, toOf } from "./moments";
import type { AimTarget, EffectUser, Harm, Healing, SendsBack, Shapeshift, Source } from "./types";

/** What a skill or a spell does. */
export const effectsOf = (game: GameData, { ref, id }: Source): readonly Effect[] => lookup(game, ref === "skill" ? "skills" : "spells", id).effects;

/** Enemies know how to use this one. Not every field of what they can: no temporary HP, no spell with the bonus action, extra damage only on a hero already wounded, and no marks. */
export function enemyCan(effect: Effect): boolean {
  if (!ruleOf(effect)?.enemies) return false;
  switch (effect.do) {
    case "damage":
      return effect.when !== "hit" || (effect.if === "wounded" && effect.spell === undefined);
    case "heal":
      return effect.when === "hit" || !effect.temporary;
    case "roll":
      return !("atLeast" in effect && effect.atLeast !== undefined);
    case "moreActions":
      return effect.spell === undefined;
    default:
      return true;
  }
}

/** Who the player has to choose among to use these: allies (themselves), enemies, both, or nobody. */
export function aimsOf(effects: readonly Effect[]): { ally: boolean; enemy: boolean } {
  const aims = effects.filter(isUsed).map(toOf);
  return { ally: aims.includes("ally"), enemy: aims.includes("enemy") };
}

/** The damage of its own a skill or a spell does, not on top of a weapon's hit or miss: the first one. */
export const harmOf = (effects: readonly Effect[]): Harm | undefined => effects.find((effect): effect is Harm => effect.do === "damage" && effect.when !== "hit" && effect.when !== "miss");

/** Using them attacks an enemy, which a charmed one doesn't do: a roll to hit, a hit that always lands, or a mark. A save is no attack. */
export const isAttack = (effects: readonly Effect[]): boolean => effects.filter(isUsed).some((effect) => effect.do === "mark" || (effect.do === "damage" && !("save" in effect && effect.save !== undefined)));

/** What the hero aims at: themselves, or the enemies at these positions (one per hit). */
export type Aim = "hero" | readonly number[];

/** Who this effect of the hero reaches when it is used: positions of enemies, -1 for the hero, nobody when it is for others than the ones aimed at. */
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
    case "all":
      return [...standing, -1];
  }
}

export const heroUser = (game: GameData, c: Character): EffectUser => ({ level: c.level, modifier: (stat) => heroModifier(game, c, stat) });

export const enemyUser = (enemy: Enemy): EffectUser => ({ level: casterLevel(enemy), modifier: (stat) => statModifier(enemy.stats?.[stat] ?? 10) });

export const NO_DICE: Dice = { count: 0, sides: 0, bonus: 0 };

/** The dice of this level: the last ones of `byLevel` it reaches, or the first ones. */
const diceAt = (dice: Dice, byLevel: DiceByLevel | undefined, level: number): Dice =>
  Object.entries(byLevel ?? {}).toSorted(([a], [b]) => Number(a) - Number(b)).reduce((now, [from, next]) => (level >= Number(from) ? next : now), dice);

/** The attacks the hero has left this turn, but for the ones an action not started yet would give. */
export const attacksLeft = ({ actions, attacks, unarmed }: TurnBudget): number => actions + attacks + (unarmed?.count ?? 0);

/** The beast (an id of `enemies`) a `shapeshift` gives at this level. */
export const formAt = ({ forms }: Shapeshift, level: number): string | undefined =>
  Object.entries(forms).toSorted(([a], [b]) => Number(a) - Number(b)).reduce<string | undefined>((now, [from, form]) => (level >= Number(from) ? form : now), undefined);

/** Dice, more of them at higher levels, and what the level and a stat add. */
interface Amount {
  dice?: Dice;
  byLevel?: DiceByLevel;
  perLevel?: number;
  stat?: string;
}

function amountOf({ dice = NO_DICE, byLevel, perLevel = 0, stat }: Amount, { level, modifier }: EffectUser, moreDice = 0): Dice {
  const own = diceAt(dice, byLevel, level);
  return { ...own, count: own.count + moreDice, bonus: own.bonus + perLevel * level + (stat === undefined ? 0 : modifier(stat)) };
}

/** What an effect rolls for its user, or null for the ones that don't roll. */
export function effectDice(effect: Effect, user: EffectUser): Dice | null {
  switch (effect.do) {
    case "heal":
      return effect.when === "hit" || effect.points ? null : amountOf(effect, user);
    case "damage":
      return amountOf(effect, user, effect.when === "hit" && effect.moreDieEvery ? Math.floor((user.level - 1) / effect.moreDieEvery) : 0);
    case "lessDamage":
      return effect.takes === undefined ? amountOf(effect, user) : null;
    case "mark":
      return effect.dice ?? null;
    case "roll":
      return "dice" in effect && effect.dice ? amountOf(effect, user) : null;
    case "moreAttacks":
      return "damage" in effect && effect.damage ? diceAt(effect.damage, effect.byLevel, user.level) : null;
    default:
      return null;
  }
}

/** What a hit sent back does. */
export const sentBackDice = ({ dice, byLevel, stat }: SendsBack, { level, modifier }: EffectUser): Dice => {
  const own = diceAt(dice, byLevel, level);
  return { ...own, bonus: own.bonus + (stat === undefined ? 0 : modifier(stat)) };
};

/** The most HP a heal brings its user to. */
export const healLimit = ({ upTo = 1 }: Pick<Healing, "upTo">, most: number): number => Math.floor(most * upTo);

/** Why this effect of a skill or a spell would do nothing now, or null. */
export function wasted(game: GameData, c: Character, { budget, effects, enemies }: Pick<BattlePhase, "budget" | "effects" | "enemies">, source: Source, effect: Effect, target = -1): Message | null {
  switch (effect.do) {
    case "heal": {
      if (effect.when === "hit" || effect.temporary) return null;
      const most = maxHp(game, c.stats, c.level);
      if (c.hp >= most) return line("inventory.hpFull", "warn");
      return c.hp >= healLimit(effect, most) ? msg("error.notHurtEnough", { hp: healLimit(effect, most) }, "warn") : null;
    }
    case "roll":
      if (effect.when !== undefined && effect.when !== "use") return null;
      if (effect.dice) return effects.inspired ? line("error.alreadyInspired", "warn") : null;
      if (effects.hidden) return line("error.alreadyHidden", "warn");
      return attacksLeft(budget) <= 0 ? line("error.nothingToAim", "warn") : null;
    case "moreActions":
      if (effect.spell === undefined) return null;
      if (budget.quickened) return line("error.alreadyQuick", "warn");
      if (!budget.bonus) return line("error.noBonus", "warn");
      return budget.costly ? line("error.oneSpell", "warn") : null;
    case "mark":
      // The mark of a spell moves with it (see spellError).
      return source.ref === "skill" && effects.marked !== null && (enemies[effects.marked]?.hp ?? 0) > 0 ? line("error.alreadyMarked", "warn") : null;
    case "hide":
      return effects.hidden ? line("error.alreadyHidden", "warn") : null;
    case "condition": {
      const { condition } = effect;
      if (target < 0) {
        if (effects.heroConditions.includes(condition)) return msg("error.alreadyHas", { enemy: c.name, condition }, "warn");
        return attacksLeft(budget) <= 0 && isForAttacksNow(game, condition) ? line("error.noAttackLeft", "warn") : null;
      }
      const enemy = enemies[target];
      if (!enemy) return null;
      const left = conditionsLeft(effect);
      if (left.some((one) => isConditionImmune(game, enemy, one))) return msg("error.conditionImmune", { enemy: nameOf(enemy) }, "warn");
      const had = effects.conditions[target]?.find((one) => left.includes(one));
      return had === undefined ? null : msg("error.alreadyHas", { enemy: nameOf(enemy), condition: had }, "warn");
    }
    case "runAway": {
      const enemy = enemies[target];
      return enemy && !canRun(game, { character: c, budget, effects, enemies }, target) ? msg("error.cantRun", { enemy: nameOf(enemy) }, "warn") : null;
    }
    case "moreAttacks": {
      const condition = cantAttack(game, effects.heroConditions);
      return condition === undefined ? null : msg("error.cantAttack", { condition }, "warn");
    }
    default:
      return null;
  }
}

/** Why the hero can't aim this skill or spell there, or null: nobody it can be for, or nothing it does would work. */
export function aimError(game: GameData, c: Character, battle: BattlePhase, source: Source, target: AimTarget): Message | null {
  const effects = effectsOf(game, source);
  const { ally, enemy } = aimsOf(effects);
  const isAimed = target === "hero" ? ally : enemy && (battle.enemies[target]?.hp ?? 0) > 0;
  if ((ally || enemy) && !isAimed) return line("error.noTarget", "error");
  const aim = target === "hero" ? target : [target];
  const errors = effects.filter(isUsed).flatMap((effect) => reach(effect, battle.enemies, aim).map((index) => wasted(game, c, battle, source, effect, index)));
  return errors.every((e) => e !== null) ? (errors[0] ?? null) : null;
}
