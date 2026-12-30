// One attack of an enemy on the hero, with the reactions of the hero against it.

import { typeAndGroup } from "../damage";
import { critDice, formatDice, rollDice } from "../dice";
import type { LessDamage, PassiveEffects } from "../effects/types";
import { effectDice, heroUser } from "../effects/utils";
import type { GameData } from "../game-data";
import { msg, nameOf, ref } from "../messages";
import { pick, type Rng } from "../rng";
import type { KnownEffect } from "../skills/types";
import { passivesIn } from "../skills/utils";
import type { Enemy, EnemyAttackOption } from "../types";
import { cantAttack, combine, conditionAdvantage, conditionDamage, endByAttack, hitHero, isHeldUpClose } from "./conditions";
import { extraParts, hurtHero } from "./damage";
import { cutRoll, react, readyReaction, shieldFrom } from "./reactions";
import { heroArmor } from "./strikes";
import type { Advantage, Turn } from "./types";
import { rollAttack, say } from "./utils";
/** The effects of this kind that work by themselves at this moment in the enemy's skills. */
export const knownToEnemy = <K extends keyof PassiveEffects>(game: GameData, enemy: Enemy, kind: K): KnownEffect<PassiveEffects[K]>[] => passivesIn(game, enemy.skills ?? [], kind);

/** The lowest d20 of its attacks that is a critical hit. */
export const enemyCrit = (game: GameData, enemy: Enemy): number => Math.min(game.rules.critRoll, ...knownToEnemy(game, enemy, "roll.always").flatMap(({ effect }) => effect.critFrom ?? []));

/** The attack it makes this time: its `attack`, or one of its `or` at random (the dice are only rolled when it has a choice). */
function chooseAttack({ attack }: Enemy, rng: Rng): Omit<EnemyAttackOption, "name"> & { bonus: number; name?: string } {
  const { or = [], count: _, ...first } = attack;
  const chosen = or.length > 0 ? pick(rng, [first, ...or]) : first;
  return { ...chosen, bonus: chosen.bonus ?? attack.bonus };
}

/** One attack on the hero. Returns whether it hit, its damage type, and the reaction that took all of its own damage off. */
export function enemyAttack(game: GameData, before: Turn, index: number, enemy: Enemy, base: Advantage, crit: number, rng: Rng): { turn: Turn; hit: boolean; damageType?: string; stopped?: KnownEffect<LessDamage> } {
  let turn = before;
  const c = turn.character;
  const { bonus, damage: power, damageType, extraDamage: parts, name, ranged, onHit } = chooseAttack(enemy, rng);
  const { heroConditions, conditions } = turn.effects;
  const advantage = combine(base, conditionAdvantage(game, conditions[index] ?? [], heroConditions, ranged === true));
  const names = { attacker: nameOf(enemy), target: c.name, ...(name !== undefined && { weapon: ref("attack", name) }) };
  const ac = heroArmor(game, turn);
  const rolled = rollAttack(game, rng, bonus, ac, crit, advantage);
  let { check } = rolled;
  turn = endByAttack(game, turn, "hero");
  // Up close, any hit on a paralyzed hero is critical.
  let result = rolled.result === "hit" && isHeldUpClose(game, heroConditions, ranged === true) ? "crit" : rolled.result;
  const shielded = result === "hit" ? shieldFrom(game, turn, check) : undefined;
  if (shielded) return { turn: say(shielded, msg("battle.miss", { ...names, ...check, ac: heroArmor(game, shielded) }, "warn")), hit: false, damageType };
  if (result === "hit") {
    const cut = cutRoll(game, turn, enemy, check, rng);
    ({ turn, check } = cut);
    if (cut.missed) result = "miss";
  }
  if (result === "miss") return { turn: say(turn, msg("battle.miss", { ...names, ...check }, "warn")), hit: false, damageType };

  const dice = result === "crit" ? critDice(power) : power;
  const diceRoll = rollDice(rng, dice);
  const plus = conditionDamage(game, conditions[index] ?? []);
  const total = Math.max(diceRoll + plus, 0);
  const stops = ({ types }: LessDamage) => !types || (damageType !== undefined && typeAndGroup(game, damageType).some((id) => types.includes(id)));
  const reaction = readyReaction(game, turn, "lessDamage.hurt", (effect) => effect.takes !== undefined && stops(effect));
  const takes = reaction?.effect.takes;
  if (reaction && takes !== undefined) {
    const params = { hero: c.name, attacker: nameOf(enemy), share: takes };
    turn = say(react(game, turn, reaction.key), msg("battle.skill.dodge", params, "good"));
  }
  const deflect = reaction ? undefined : readyReaction(game, turn, "lessDamage.hurt", (effect) => effect.takes === undefined && stops(effect));
  const lessDice = deflect && effectDice(deflect.effect, heroUser(game, c));
  const less = lessDice ? Math.max(rollDice(rng, lessDice), 0) : 0;
  if (deflect) turn = say(react(game, turn, deflect.key), msg("battle.skill.deflect", { hero: c.name, skill: ref("skill", deflect.key), attacker: nameOf(enemy), less }, "good"));
  const damage = Math.max((takes === undefined ? total : Math.floor(total * takes)) - less, 0);
  const params = { ...names, damage, plus, ...check, dice: formatDice(dice), diceRoll };
  const message = result === "crit" ? msg("battle.crit", params, "warn") : msg("battle.hit", params);
  const hurt = extraParts(game, hurtHero(game, say(turn, message), damage, damageType).turn, "hero", parts, rng, { crit: result === "crit", share: takes ?? 1, less: Math.max(less - total, 0) });
  return { turn: onHit ? hitHero(game, hurt, onHit, rng) : hurt, hit: true, damageType, ...(less >= total && { stopped: deflect }) };
}

/** The hero runs from the enemy at `index`: it strikes at them once, with its own attack if that is a melee one, and it can. */
export function enemyPartingStrike(game: GameData, turn: Turn, index: number, rng: Rng): Turn {
  const enemy = turn.enemies[index];
  if (!enemy || enemy.hp <= 0 || enemy.attack.ranged || cantAttack(game, turn.effects.conditions[index] ?? []) !== undefined) return turn;
  const said = say(turn, msg("battle.runAway.strike", { attacker: nameOf(enemy), target: turn.character.name }, "bad"));
  const { or: _, ...own } = enemy.attack;
  return enemyAttack(game, said, index, { ...enemy, attack: own }, 0, enemyCrit(game, enemy), rng).turn;
}
