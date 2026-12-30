// What the skills and spells of enemies do: each effect, on the enemy itself, the hero or everyone. Costs are paid before.

import { casterLevel } from "../challenge";
import { checkBonus, enemyCheck, hasCheck } from "../checks";
import { PASSIVE_BASE } from "../checks/constants";
import { critDice, formatDice, rollDice } from "../dice";
import type { Effect, Harm, Healing, Hide, Source } from "../effects/types";
import { isUsed, toOf } from "../effects/moments";
import { effectDice, enemyUser, healLimit } from "../effects/utils";
import { lookup, type GameData } from "../game-data";
import { msg, nameOf } from "../messages";
import type { Rng } from "../rng";
import { usesFor } from "../skills/utils";
import { cantripSteps, hitsAt } from "../spells/utils";
import { enemySpellDc } from "../stats";
import type { Dice, Enemy } from "../types";
import { checkEdge, conditionAdvantage, endByAttack, enemySkillDc, gainCondition, type Holder } from "./conditions";
import { healEnemy } from "./damage";
import { alwaysHit, curse, driveAway, land, saveOrHarm, type Blow, type User } from "./landing";
import { cutRoll, shieldFrom, stopSpell } from "./reactions";
import { heroArmor } from "./strikes";
import { summon } from "./summon";
import type { Turn } from "./types";
import { rollAttack, rollD20, say, withEffects } from "./utils";

/** What an enemy has left of its turn. Like the hero's, filled again at each of its turns. */
export interface EnemyBudget {
  actions: number;
  bonus: boolean;
  /** Its extra damage that lands once a turn is still there. */
  extra: boolean;
}

/** A battle in the middle of an enemy's turn. */
export interface EnemyMove {
  turn: Turn;
  budget: EnemyBudget;
}

/** It would do something to the hero when used. */
const isAtHero = (effect: Effect): boolean => isUsed(effect) && (effect.do === "damage" || effect.do === "condition" || effect.do === "runAway") && toOf(effect) !== "self";

/** These effects of a skill or a spell of the enemy at `index`, in order. A shield of the hero may stop all of a spell, for them only. */
export function enemyEffects(game: GameData, before: EnemyMove, index: number, source: Source, effects: readonly Effect[], rng: Rng): EnemyMove {
  const user = before.turn.enemies[index];
  const stopped = user && effects.some(isAtHero) ? stopSpell(game, before.turn, source, user) : undefined;
  const start = stopped ? { ...before, turn: stopped } : before;
  const reached = (turn: Turn, effect: Effect) => reachOf(turn, index, effect).filter((who) => who !== "hero" || !stopped);
  return effects.reduce((now, effect) => {
    const enemy = now.turn.enemies[index];
    if (!enemy || enemy.hp <= 0) return now;
    switch (effect.do) {
      case "summon":
        return { ...now, turn: summon(game, now.turn, enemy, source, effect.enemies) };
      case "damage":
        return effect.when === "hit" || effect.when === "miss" ? now : { ...now, turn: harm(game, now.turn, index, source, effect, reached(now.turn, effect), rng) };
      case "condition":
        return { ...now, turn: toOf(effect) === "self" ? gainCondition(now.turn, index, effect.condition) : reached(now.turn, effect).reduce((turn, who) => curse(game, turn, who, source, effect, enemyUses(game, enemy, index), rng), now.turn) };
      case "runAway":
        return { ...now, turn: reached(now.turn, effect).reduce((turn, who) => driveAway(game, turn, who, source, effect, enemyUses(game, enemy, index), rng), now.turn) };
      case "heal":
        return effect.when === "hit" ? now : { ...now, turn: healSelf(game, now.turn, index, source, effect, rng) };
      case "moreActions":
        if (effect.count === undefined) return now;
        return { turn: say(now.turn, msg("battle.skill.surge", { hero: nameOf(enemy) }, "bad")), budget: { ...now.budget, actions: now.budget.actions + effect.count } };
      case "hide":
        return { ...now, turn: enemyHide(game, now.turn, index, effect, rng) };
      default:
        // The checker says which effects an enemy can't use yet.
        return now;
    }
  }, start);
}

/** What an effect rolls for an enemy: cantrips grow with its caster level (from its CR), as with heroes. */
function powerOf(game: GameData, enemy: Enemy, { ref, id }: Source, effect: Effect): Dice | null {
  const power = effectDice(effect, enemyUser(enemy));
  const grows = ref === "spell" && lookup(game, "spells", id).cantrip === true;
  return power && grows ? { ...power, count: power.count + cantripSteps(game, casterLevel(enemy)) } : power;
}

/** The enemy at `index` as the user of an effect. Others save against 8 + the modifier of its stat + its proficiency, or against the save DC of its spells. */
const enemyUses = (game: GameData, enemy: Enemy, index: number): User => ({ who: index, dc: (_turn, stat) => (stat === undefined ? enemySpellDc(game, enemy) : enemySkillDc(game, enemy, stat)) });

/** Who an effect of the enemy at `index` reaches: the hero, and with `to: "all"`, every enemy standing, itself the last. */
const reachOf = (turn: Turn, index: number, effect: Effect): readonly Holder[] =>
  toOf(effect) === "all" ? ["hero", ...turn.enemies.flatMap(({ hp }, i) => (hp > 0 && i !== index ? [i] : [])), index] : ["hero"];

/** The enemy at `index` hurts the ones the effect is for (`reached`): they save, or its hits land on them. */
function harm(game: GameData, before: Turn, index: number, source: Source, effect: Harm, reached: readonly Holder[], rng: Rng): Turn {
  const enemy = before.enemies[index];
  const power = enemy && powerOf(game, enemy, source, effect);
  if (!enemy || !power || reached.length === 0 || before.character.hp <= 0) return before;
  const blow: Blow = { source, effect, power, user: enemyUses(game, enemy, index) };
  const { save } = effect;
  if (save === undefined) {
    const hits = source.ref === "spell" ? hitsAt(game, lookup(game, "spells", source.id), effect, casterLevel(enemy)) : (effect.hits ?? 1);
    const once = (now: Turn, who: Holder) => (who === "hero" && effect.roll === "attack" ? strike(game, now, index, blow, rng) : alwaysHit(game, now, who, blow, rng));
    // One that has fallen takes no more of them.
    return reached.reduce((start, who) => Array.from({ length: hits }).reduce<Turn>((now) => (who === "hero" && now.character.hp <= 0 ? now : once(now, who)), start), before);
  }
  const names = { hero: nameOf(enemy) };
  const said = say(before, source.ref === "spell" ? msg("battle.spell.cast", { ...names, spell: source }, "bad") : msg("battle.skill.harm", { ...names, skill: source, target: before.character.name }, "bad"));
  // Rolled after the first save, once for everyone.
  let rolled: number | undefined;
  const roll = () => (rolled ??= rollDice(rng, power));
  return reached.reduce((now, who) => saveOrHarm(game, now, who, blow, save, roll, rng), said);
}

/** One hit that rolls to attack the hero. */
function strike(game: GameData, start: Turn, index: number, blow: Blow, rng: Rng): Turn {
  let before = start;
  const enemy = before.enemies[index];
  if (!enemy) return before;
  const { source, power } = blow;
  const names = { attacker: nameOf(enemy), target: before.character.name, spell: source };
  const conditions = conditionAdvantage(game, before.effects.conditions[index] ?? [], before.effects.heroConditions, true);
  let { check, result } = rollAttack(game, rng, enemy.attack.bonus, heroArmor(game, before), undefined, conditions);
  before = endByAttack(game, before, "hero");
  const shielded = result === "hit" ? shieldFrom(game, before, check) : undefined;
  if (shielded) return say(shielded, msg("battle.spell.miss", { ...names, ...check, ac: heroArmor(game, shielded) }, "good"));
  if (result === "hit") {
    const cut = cutRoll(game, before, enemy, check, rng);
    ({ turn: before, check } = cut);
    if (cut.missed) result = "miss";
  }
  if (result === "miss") return say(before, msg("battle.spell.miss", { ...names, ...check }, "good"));
  const dice = result === "crit" ? critDice(power) : power;
  const damage = rollDice(rng, dice);
  const params = { ...names, damage, ...check, dice: formatDice(dice), diceRoll: damage };
  return land(game, say(before, msg("battle.spell.strike", params, "bad")), "hero", blow, damage, rng, { crit: result === "crit" });
}

/** An enemy's healing. Out of a pool of `points`, it takes the whole pool at once. */
function healSelf(game: GameData, turn: Turn, index: number, source: Source, effect: Healing, rng: Rng): Turn {
  const enemy = turn.enemies[index];
  const pool = enemy && effect.points ? usesFor(game, lookup(game, "skills", source.id), enemyUser(enemy)) : null;
  const power = enemy && (pool === null ? powerOf(game, enemy, source, effect) : { count: 0, sides: 0, bonus: pool });
  if (!enemy || !power) return turn;
  const diceRoll = rollDice(rng, power);
  const { turn: healed, hp } = healEnemy(game, turn, index, Math.min(diceRoll, healLimit(effect, enemy.maxHp) - enemy.hp));
  return say(healed, msg("battle.skill.heal", { hero: nameOf(enemy), skill: source, hp, dice: formatDice(power), diceRoll }, "bad"));
}

/** Nimble Escape: its check (sneak) against the effect's `target` (D&D's Hide: 15), or else 10 + the hero's opposing one (spot). */
function enemyHide(game: GameData, turn: Turn, index: number, effect: Hide, rng: Rng): Turn {
  const enemy = turn.enemies[index];
  // A skill of a check the game doesn't have does nothing (the checker says so).
  if (!enemy || !hasCheck(game, effect.check)) return turn;
  const { opposedBy, target: plain } = lookup(game, "checks", effect.check);
  const against = opposedBy === undefined ? plain : PASSIVE_BASE + checkBonus(game, turn.character, opposedBy);
  const d = rollD20(game, rng, checkEdge(game, turn.effects.conditions[index] ?? []));
  const check = { roll: d.roll, bonus: (enemyCheck(game, enemy, effect.check) ?? 0) + (d.flat ?? 0), target: effect.target ?? against };
  if (check.roll + check.bonus < check.target) return say(turn, msg("battle.skill.hideFail", { hero: nameOf(enemy), ...check }, "good"));
  return say(withEffects(turn, { enemyHidden: { ...turn.effects.enemyHidden, [index]: check.roll + check.bonus } }), msg("battle.skill.hide", { hero: nameOf(enemy), ...check }, "bad"));
}
