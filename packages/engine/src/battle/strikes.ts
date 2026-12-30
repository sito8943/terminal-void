// The hero's blows: weapon attacks, the extra damage on top of them, and what an attack roll takes and gives away.

import { hasCheck, rollCheck } from "../checks";
import { critDice, formatDice, rollDice } from "../dice";
import type { HitDamage } from "../effects/types";
import { effectDice, heroUser } from "../effects/utils";
import { lookup, type GameData } from "../game-data";
import { msg, nameOf, ref } from "../messages";
import type { Rng } from "../rng";
import type { KnownEffect } from "../skills/types";
import { attacksPerAction, critRoll, knownEffects, skillsOf } from "../skills/utils";
import { armorClass, attackBonus, damageBonus, mainBonus, proficiency } from "../stats";
import type { ConditionHit, DamageCondition, DamagePart, Dice, Ref, UnarmedStrikes } from "../types";
import { canReact, cantAttack, checkEdge, combine, conditionAdvantage, conditionAttack, conditionDamage, endByAttack, heroHas, hitEnemy, isHeldUpClose } from "./conditions";
import { DAMAGE_PRIORITY } from "./constants";
import { extraParts, hurtEnemy } from "./damage";
import { inspireAttack } from "./inspire";
import type { Advantage, Strike, Turn } from "./types";
import { isStanding, rollAttack, say, spend, withEffects } from "./utils";

/** The hero attacks better from hiding, or after aiming; worse one that hides. (A sleeping one: its conditions.) */
export const heroAdvantage = ({ effects }: Turn, index: number): Advantage => combine(effects.hidden || effects.aiming ? 1 : 0, effects.enemyHidden[index] ? -1 : 0);

/** Before attacking a hidden enemy, the hero looks for it: their spot check against its hide roll. Finding it ends its hiding. */
export function seek(game: GameData, turn: Turn, index: number, rng: Rng): Turn {
  const total = turn.effects.enemyHidden[index] ?? 0;
  const enemy = turn.enemies[index];
  if (total <= 0 || !enemy || !hasCheck(game, "spot")) return turn;
  const { success, ...check } = rollCheck(game, turn.character, "spot", rng, [], total, checkEdge(game, turn.effects.heroConditions));
  if (!success) return turn;
  return say(withEffects(turn, { enemyHidden: { ...turn.effects.enemyHidden, [index]: 0 } }), msg("battle.foundEnemy", { enemy: nameOf(enemy), ...check }, "good"));
}

/** An attack roll gives away a hidden hero and uses up the aim. */
export const revealed = (turn: Turn): Turn => withEffects(turn, { hidden: false, aiming: false });

/** The hero's armor in this battle: theirs or their form's, and what a shield spell adds. */
export const heroArmor = (game: GameData, { character, effects }: Turn): number =>
  (effects.form ? lookup(game, "enemies", effects.form).ac : armorClass(game, character)) + effects.shield;

/** Damage a skill or a mark adds to a hit; a critical one rolls its dice twice too. */
function extraDamage(game: GameData, turn: Turn, source: Ref, power: Dice | null, ownType: string | undefined, { index, crit, damageType }: Strike, rng: Rng): Turn {
  const enemy = turn.enemies[index];
  if (!enemy || enemy.hp <= 0 || !power) return turn;
  const dice = crit ? critDice(power) : power;
  const damage = rollDice(rng, dice);
  const params = { skill: source, target: nameOf(enemy), damage, dice: formatDice(dice), diceRoll: damage };
  return hurtEnemy(game, say(turn, msg("battle.skill.extra", params)), index, damage, rng, ownType ?? damageType);
}

/** The damage of the mark of a spell the hero keeps up (Hex). */
function markDamage(game: GameData, turn: Turn, strike: Strike, rng: Rng): Turn {
  const key = turn.effects.concentration;
  const mark = key ? lookup(game, "spells", key).effects.find((effect) => effect.do === "mark") : undefined;
  if (!key || !mark?.dice || turn.effects.marked !== strike.index || (strike.spell && !mark.spells)) return turn;
  return extraDamage(game, turn, ref("spell", key), mark.dice, mark.damageType, strike, rng);
}

/** Whether the condition of extra damage holds for this hit. */
function applies(turn: Turn, { index, advantage, wounded }: Strike, when: DamageCondition | undefined): boolean {
  switch (when) {
    case undefined:
      return true;
    case "marked":
      return turn.effects.marked === index;
    case "advantage":
      return advantage > 0;
    case "wounded":
      return wounded;
  }
}

/** What lands on every hit goes first. */
const priorityOf = (effect: HitDamage): number => (effect.if === undefined ? -1 : DAMAGE_PRIORITY.indexOf(effect.if));

/** Everything that lands on top of a hit, in the order of DAMAGE_PRIORITY; only one of the once-per-turn ones. */
export function extraDamages(game: GameData, before: Turn, strike: Strike, rng: Rng): Turn {
  // What a mark of a skill does is damage on a hit too: on the marked one.
  const marks: KnownEffect<HitDamage>[] = skillsOf(game, before.character).flatMap((key) => lookup(game, "skills", key).effects.flatMap((mark) => (mark.do === "mark" && mark.dice ? [{ key, effect: { ...mark, do: "damage", when: "hit", if: "marked" } }] : [])));
  const extras = [...marks, ...knownEffects(game, before.character, "damage.hit")]
    // The damage of one spell is in what that spell rolls.
    .filter(({ effect }) => effect.spell === undefined && (!strike.spell || effect.spells) && applies(before, strike, effect.if) && (effect.while === undefined || heroHas(before, effect.while)))
    .toSorted((a, b) => priorityOf(a.effect) - priorityOf(b.effect));
  const always = extras.filter(({ effect }) => !effect.oncePerTurn);
  const user = heroUser(game, before.character);
  const turn = always.reduce((t, { key, effect }) => extraDamage(game, t, ref("skill", key), effectDice(effect, user), effect.damageType, strike, rng), markDamage(game, before, strike, rng));
  const once = extras.find(({ effect }) => effect.oncePerTurn);
  if (!once || !turn.budget.extra || !isStanding(turn.enemies, strike.index)) return turn;
  return extraDamage(game, spend(turn, { extra: false }), ref("skill", once.key), effectDice(once.effect, user), once.effect.damageType, strike, rng);
}

/** A weapon attack that missed: a skill like Graze still does some damage. */
function graze(game: GameData, turn: Turn, index: number, rng: Rng): Turn {
  const { character: c, enemies } = turn;
  const enemy = enemies[index];
  const skill = knownEffects(game, c, "damage.miss")[0];
  const power = skill && effectDice(skill.effect, heroUser(game, c));
  const damage = power ? rollDice(rng, power) : 0;
  if (!enemy || !skill || damage <= 0) return turn;
  const params = { skill: ref("skill", skill.key), hero: c.name, target: nameOf(enemy), damage };
  return hurtEnemy(game, say(turn, msg("battle.skill.graze", params)), index, damage, rng, c.weapon.damageType);
}

/** What the hero strikes with. */
interface Arms {
  bonus: number;
  crit: number;
  dice: Dice;
  /** Added to the dice, and said apart from them. */
  plus: number;
  ranged: boolean;
  damageType?: string;
  extraDamage?: readonly DamagePart[];
  onHit?: ConditionHit;
  /** The weapon in their hands, not their fists or a beast's teeth. */
  weapon: boolean;
}

/** The attack of the hero's form, their unarmed strikes, or their weapon. */
function armsOf(game: GameData, turn: Turn, unarmed?: UnarmedStrikes): Arms {
  const { character: c, effects } = turn;
  if (effects.form) {
    const { bonus, damage, damageType, extraDamage: parts, ranged = false, onHit } = lookup(game, "enemies", effects.form).attack;
    return { bonus, crit: game.rules.critRoll, dice: damage, plus: 0, ranged, damageType, extraDamage: parts, onHit, weapon: false };
  }
  const { damageType, extraDamage: parts, ranged = false, damage } = c.weapon;
  if (unarmed) return { bonus: proficiency(game, c.level) + mainBonus(game, c), crit: game.rules.critRoll, dice: unarmed.damage, plus: mainBonus(game, c), ranged: false, damageType: unarmed.damageType, weapon: false };
  return { bonus: attackBonus(game, c) + conditionAttack(game, turn), crit: critRoll(game, c), dice: damage, plus: damageBonus(game, c), ranged, damageType, extraDamage: parts, weapon: true };
}

/** One attack on the enemy at `index`, already paid for: seeks it if hidden, rolls, and adds the skills' damage. */
function weaponStrike(game: GameData, start: Turn, index: number, rng: Rng, unarmed?: UnarmedStrikes): Turn {
  const enemy = start.enemies[index];
  if (!enemy) return start;
  const before = seek(game, start, index, rng);
  const { character: c } = before;
  const arms = armsOf(game, before, unarmed);
  const { ranged, damageType } = arms;
  const targetConditions = before.effects.conditions[index] ?? [];
  const advantage = combine(heroAdvantage(before, index), conditionAdvantage(game, before.effects.heroConditions, targetConditions, ranged));
  const { turn: rolled, check, result: landed } = inspireAttack(game, before, rollAttack(game, rng, arms.bonus, enemy.ac, arms.crit, advantage), rng);
  // Up close, any hit on a paralyzed one is critical.
  const result = landed === "hit" && isHeldUpClose(game, targetConditions, ranged) ? "crit" : landed;
  const names = { attacker: c.name, target: nameOf(enemy) };
  let turn = endByAttack(game, revealed(spend(rolled, { hit: undefined })), index);
  if (result === "miss") {
    const missed = say(turn, msg("battle.miss", { ...names, ...check }, "warn"));
    return arms.weapon ? graze(game, missed, index, rng) : missed;
  }

  const crit = result === "crit";
  const dice = crit ? critDice(arms.dice) : arms.dice;
  const diceRoll = rollDice(rng, dice);
  const plus = arms.plus + conditionDamage(game, before.effects.heroConditions);
  const params = { ...names, damage: diceRoll + plus, plus, ...check, dice: formatDice(dice), diceRoll };
  turn = say(turn, crit ? msg("battle.crit", params, "warn") : msg("battle.hit", params));
  turn = extraParts(game, hurtEnemy(game, turn, index, params.damage, rng, damageType), index, arms.extraDamage, rng, { crit });
  if (arms.onHit) turn = hitEnemy(game, turn, index, arms.onHit, rng);
  return extraDamages(game, spend(turn, { hit: { index, crit, ranged } }), { index, crit, advantage, wounded: enemy.hp < enemy.maxHp, damageType }, rng);
}

/** Once per turn, a skill like Horde Breaker attacks the first other enemy standing too, for free. */
function secondStrike(game: GameData, turn: Turn, index: number, rng: Rng): Turn {
  const skill = knownEffects(game, turn.character, "moreAttacks.hit")[0];
  const other = turn.enemies.findIndex((_, i) => i !== index && isStanding(turn.enemies, i));
  if (!skill || !turn.budget.second || other < 0 || turn.character.hp <= 0) return turn;
  const target = nameOf(turn.enemies[other]!);
  const said = say(spend(turn, { second: false }), msg("battle.skill.second", { skill: ref("skill", skill.key), hero: turn.character.name, target }, "good"));
  return weaponStrike(game, said, other, rng);
}

/** The enemy at `index` runs from the hero, who strikes at it with a melee weapon if their reaction is free. */
export function partingStrike(game: GameData, turn: Turn, index: number, rng: Rng): Turn {
  const { character: c, effects, enemies } = turn;
  const enemy = enemies[index];
  if (!enemy || c.hp <= 0 || !canReact(game, turn) || cantAttack(game, effects.heroConditions) !== undefined || armsOf(game, turn).ranged) return turn;
  return weaponStrike(game, say(spend(turn, { reaction: false }), msg("battle.runAway.strike", { attacker: c.name, target: nameOf(enemy) }, "good")), index, rng);
}

/** One attack on the enemy at `index`: one of the attack action's (or its first), and after them, an unarmed strike a skill gave. */
export function heroAttack(game: GameData, start: Turn, index: number, rng: Rng): Turn {
  if (!start.enemies[index]) return start;
  const { budget, character: c, effects } = start;
  const { unarmed } = budget;
  if (budget.attacks <= 0 && budget.actions <= 0 && unarmed) return weaponStrike(game, spend(start, { unarmed: { ...unarmed, count: unarmed.count - 1 } }), index, rng, unarmed);
  const perAction = effects.form ? lookup(game, "enemies", effects.form).attack.count : attacksPerAction(game, c);
  const paid = budget.attacks > 0 ? { attacks: budget.attacks - 1 } : { actions: budget.actions - 1, attacks: perAction - 1 };
  return secondStrike(game, weaponStrike(game, spend(start, paid), index, rng), index, rng);
}
