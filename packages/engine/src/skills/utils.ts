import { cantAttack, isForAttacksNow } from "../battle/conditions";
import { learnLevel, lookup, type GameData } from "../game-data";
import { line, msg, ref } from "../messages";
import { casterLevel } from "../challenge";
import { heroModifier, maxHp, statModifier, weaponCrit } from "../stats";
import type { BattlePhase, Character, Dice, DiceByLevel, Enemy, Message, Skill, SkillEffect, TurnBudget } from "../types";
import { EFFECTS, PASSIVE } from "./constants";
import type { EffectOf, EffectTarget, KnownEffect, SendsBack, SkillEffectKind, SkillTarget, SkillUser } from "./types";

/** Every skill of the hero's class, learned or not. */
export const classSkills = (game: GameData, c: Character): string[] =>
  Object.keys(game.skills).filter((k) => learnLevel(lookup(game, "skills", k), c.stats.id) !== undefined);

/** Skills the hero knows at their level. */
export const skillsOf = (game: GameData, c: Character): string[] =>
  classSkills(game, c).filter((k) => (learnLevel(lookup(game, "skills", k), c.stats.id) ?? 1) <= c.level);

/** The blocks of this kind in the skills the hero knows, in the order of the game's table. */
export function knownEffects<K extends SkillEffectKind>(game: GameData, c: Character, kind: K): KnownEffect<K>[] {
  const ofKind = (effect: SkillEffect): effect is EffectOf<K> => effect.do === kind;
  return skillsOf(game, c).flatMap((key) => lookup(game, "skills", key).effects.filter(ofKind).map((effect) => ({ key, effect })));
}

export const heroUser = (game: GameData, c: Character): SkillUser => ({ level: c.level, modifier: (stat) => heroModifier(game, c, stat) });

export const enemyUser = (enemy: Enemy): SkillUser => ({ level: casterLevel(enemy), modifier: (stat) => statModifier(enemy.stats?.[stat] ?? 10) });

const NO_DICE: Dice = { count: 0, sides: 0, bonus: 0 };

/** The dice of this level: the last ones of `byLevel` it reaches, or the first ones. */
const diceAt = (dice: Dice, byLevel: DiceByLevel | undefined, level: number): Dice =>
  Object.entries(byLevel ?? {}).toSorted(([a], [b]) => Number(a) - Number(b)).reduce((now, [from, next]) => (level >= Number(from) ? next : now), dice);

/** The attacks the hero has left this turn, but for the ones an action not started yet would give. */
export const attacksLeft = ({ actions, attacks, unarmed }: TurnBudget): number => actions + attacks + (unarmed?.count ?? 0);

/** The beast (an id of `enemies`) a `shapeshift` gives at this level. */
export const formAt = ({ forms }: EffectOf<"shapeshift">, level: number): string | undefined =>
  Object.entries(forms).toSorted(([a], [b]) => Number(a) - Number(b)).reduce<string | undefined>((now, [from, form]) => (level >= Number(from) ? form : now), undefined);

/** What a block rolls for its user, or null for the ones that don't roll. */
export function effectDice(effect: SkillEffect, { level, modifier }: SkillUser): Dice | null {
  switch (effect.do) {
    case "heal": {
      const { dice = NO_DICE, perLevel = 0, stat, points } = effect;
      return points ? null : { ...dice, bonus: dice.bonus + perLevel * level + (stat === undefined ? 0 : modifier(stat)) };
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
export const sentBackDice = ({ dice, byLevel, stat }: SendsBack, { level, modifier }: SkillUser): Dice => {
  const own = diceAt(dice, byLevel, level);
  return { ...own, bonus: own.bonus + (stat === undefined ? 0 : modifier(stat)) };
};

/** What a skill rolls for this hero (its first block that rolls), or null. */
export const skillDice = (game: GameData, c: Character, key: string): Dice | null =>
  lookup(game, "skills", key).effects.map((e) => effectDice(e, heroUser(game, c))).find((dice) => dice !== null) ?? null;

/** Attacks in one attack action. */
export const attacksPerAction = (game: GameData, c: Character): number =>
  Math.max(1, ...knownEffects(game, c, "attacks").map(({ effect }) => effect.count));

/** Lowest attack d20 that is a critical hit for this hero. */
export const critRoll = (game: GameData, c: Character): number =>
  Math.min(weaponCrit(game, c), ...knownEffects(game, c, "critFrom").map(({ effect }) => effect.roll));

/** The skill whose uses this one spends: another's, or its own. */
const poolOf = (game: GameData, { id, sharesUses }: Skill): Skill => lookup(game, "skills", sharesUses ?? id);

/** How many uses a skill has in one battle for its user; null if there is no limit. */
export function usesFor(game: GameData, skill: Skill, { level, modifier }: SkillUser): number | null {
  const { uses } = poolOf(game, skill);
  if (uses === undefined) return null;
  return typeof uses === "number" ? uses : Math.max((uses.perLevel ?? 0) * level + (uses.stat === undefined ? 0 : modifier(uses.stat)), 1);
}

/** How many times it can still be used, from what each skill has spent; null if there is no limit. */
export function usesLeftOf(game: GameData, skill: Skill, user: SkillUser, used: Readonly<Partial<Record<string, number>>>): number | null {
  const all = usesFor(game, skill, user);
  return all === null ? null : Math.floor((all - (used[poolOf(game, skill).id] ?? 0)) / (skill.spends ?? 1));
}

/** What each skill has spent once this one is used, or `amount` of its uses are. */
export function spendUses(game: GameData, used: Readonly<Partial<Record<string, number>>>, skill: Skill, amount = skill.spends ?? 1): Partial<Record<string, number>> {
  const { id } = poolOf(game, skill);
  return { ...used, [id]: (used[id] ?? 0) + amount };
}

/** Times the hero can use it in one battle; null if there is no limit. */
export function skillUses(game: GameData, c: Character, key: string): number | null {
  const skill = lookup(game, "skills", key);
  const all = usesFor(game, skill, heroUser(game, c));
  return all === null ? null : Math.floor(all / (skill.spends ?? 1));
}

/** Uses left in this battle; null if there is no limit. */
export const skillUsesLeft = (game: GameData, c: Character, battle: Pick<BattlePhase, "effects">, key: string): number | null =>
  usesLeftOf(game, lookup(game, "skills", key), heroUser(game, c), battle.effects.used);

/** The most HP a healing block brings its user to. */
export const healLimit = ({ upTo = 1 }: EffectOf<"heal">, most: number): number => Math.floor(most * upTo);

/** Why this block would do nothing now, or null. */
export function wasted(game: GameData, c: Character, { budget, effects, enemies }: Pick<BattlePhase, "budget" | "effects" | "enemies">, effect: SkillEffect, target = -1): Message | null {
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

/** Who this effect is for. */
export const toOf = (effect: SkillEffect): EffectTarget => ("to" in effect ? effect.to : undefined) ?? EFFECTS[effect.do].to[0];

/** Who its user has to choose among to use this skill: allies (themselves), enemies, both, or nobody. */
export function skillAims(game: GameData, key: string): { ally: boolean; enemy: boolean } {
  const aims = lookup(game, "skills", key).effects.filter((e) => !PASSIVE.has(e.do)).map(toOf);
  return { ally: aims.includes("ally"), enemy: aims.includes("enemy") };
}

/** An effect that happens when a skill is used, and the enemy it happens to (-1 when it is for its user). */
export interface AimedEffect {
  effect: SkillEffect;
  index: number;
}

/** What happens when the hero uses this skill on `target`: only the effects for that target, and the ones that need none. */
export function aimedEffects(game: GameData, enemies: readonly Enemy[], key: string, target: SkillTarget): AimedEffect[] {
  const standing = enemies.flatMap(({ hp }, index) => (hp > 0 ? [index] : []));
  const aimed: Record<EffectTarget, readonly number[]> = {
    self: [-1],
    ally: target === "hero" ? [-1] : [],
    enemy: standing.filter((index) => index === target),
    enemies: standing,
  };
  return lookup(game, "skills", key).effects.filter((e) => !PASSIVE.has(e.do)).flatMap((effect) => aimed[toOf(effect)].map((index) => ({ effect, index })));
}

/** Why the hero can't use this skill now, or null if they can. `target` only matters for skills with something to aim (see skillAims). */
export function skillError(game: GameData, c: Character, battle: BattlePhase, key: string, target: SkillTarget): Message | null {
  if (!skillsOf(game, c).includes(key)) return line("error.unknownSkill", "error");
  const { cost, effects, hp } = lookup(game, "skills", key);
  if (cost === "passive" || cost === "reaction") return msg("error.skillPassive", { skill: ref("skill", key) }, "warn");
  // Leaving a form costs no use.
  const leaves = !!battle.effects.form && effects.some((e) => e.do === "shapeshift");
  if (!leaves && skillUsesLeft(game, c, battle, key) === 0) return msg("error.skillSpent", { skill: ref("skill", key) }, "error");
  if (cost === "bonus" && !battle.budget.bonus) return line("error.noBonus", "warn");
  if (cost === "action" && battle.budget.actions <= 0) return line("error.noAction", "warn");
  if (hp && c.hp <= hp) return msg("error.notEnoughHp", { cost: hp }, "error");
  const aims = skillAims(game, key);
  const isAimed = target === "hero" ? aims.ally : aims.enemy && (battle.enemies[target]?.hp ?? 0) > 0;
  if ((aims.ally || aims.enemy) && !isAimed) return line("error.noTarget", "error");
  // Refused only if nothing it does would work.
  const errors = aimedEffects(game, battle.enemies, key, target).map(({ effect, index }) => wasted(game, c, battle, effect, index));
  return errors.every((e) => e !== null) ? (errors[0] ?? null) : null;
}
