// What the skills and spells of enemies do: each effect, on the enemy itself or the hero. Costs are paid before.

import { casterLevel } from "../challenge";
import { raceOf } from "../character";
import { checkBonus, enemyCheck, hasCheck } from "../checks";
import { PASSIVE_BASE } from "../checks/constants";
import { critDice, formatDice, rollDice } from "../dice";
import type { Effect, Harm, Healing, Hide, Inflict, Source } from "../effects/types";
import { momentOf, toOf } from "../effects/moments";
import { effectDice, effectsOf, enemyUser, healLimit } from "../effects/utils";
import { lookup, type GameData } from "../game-data";
import { msg, nameOf } from "../messages";
import type { Rng } from "../rng";
import { usesFor } from "../skills/utils";
import { cantripSteps, hitsAt } from "../spells/utils";
import { enemySpellDc, heroSave } from "../stats";
import type { Condition, Dice, Enemy, SaveKey } from "../types";
import { bestSave, checkEdge, combine, conditionAdvantage, endByAttack, enemySkillDc, gainCondition, heroHas, saveEdge, withCondition } from "./conditions";
import { extraParts, healEnemy, hurtHero, type PartRoll } from "./damage";
import { inspire } from "./inspire";
import { cutRoll } from "./reactions";
import { heroArmor } from "./strikes";
import { summon } from "./summon";
import type { Advantage, Turn } from "./types";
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

/** The hero never gets it: their race's immunities. */
export const heroImmune = (game: GameData, turn: Turn, condition: Condition): boolean => raceOf(game, turn.character.race)?.conditionImmunities?.includes(condition) === true;

/** These effects of a skill or a spell of the enemy at `index`, in order. */
export function enemyEffects(game: GameData, start: EnemyMove, index: number, source: Source, effects: readonly Effect[], rng: Rng): EnemyMove {
  return effects.reduce((now, effect) => {
    const enemy = now.turn.enemies[index];
    if (!enemy) return now;
    switch (effect.do) {
      case "summon":
        return { ...now, turn: summon(game, now.turn, enemy, source, effect.enemies) };
      case "damage":
        return effect.when === "hit" || effect.when === "miss" ? now : { ...now, turn: harm(game, now.turn, index, source, effect, rng) };
      case "condition":
        return { ...now, turn: toOf(effect) === "self" ? gainCondition(now.turn, index, effect.condition) : curse(game, now.turn, index, source, effect, rng) };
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

/** What the hero must reach to save from an effect of this enemy: 8 + the modifier of its stat + its proficiency, or the save DC of its spells. */
const saveDc = (game: GameData, enemy: Enemy, stat: string | undefined): number => (stat === undefined ? enemySpellDc(game, enemy) : enemySkillDc(game, enemy, stat));

/** What helps the hero save from this: their race may save better against magic, with advantage and with a bonus of its own. */
function helpAgainst(game: GameData, { character }: Turn, { ref }: Source): { edge: Advantage; bonus: number } {
  const race = ref === "spell" ? raceOf(game, character.race) : undefined;
  return { edge: race?.magicResistance ? 1 : 0, bonus: race?.spellSaves ?? 0 };
}

/** The hero saves against an enemy, with what helps them against this one; a die kept for it may turn it. */
function heroSaves(game: GameData, turn: Turn, save: SaveKey, dc: number, rng: Rng, { edge: own = 0, bonus = 0 }: { edge?: Advantage; bonus?: number } = {}) {
  // Its conditions may make it worse, or fail it (paralyzed against a DEX save).
  const edge = saveEdge(game, turn.effects.heroConditions, save);
  const d = rollD20(game, rng, combine(own, edge === "fail" ? 0 : edge));
  const rolled = { ...d, bonus: heroSave(game, turn.character, save) + bonus + (d.flat ?? 0), dc };
  const passed = edge !== "fail" && rolled.roll + rolled.bonus >= rolled.dc;
  if (passed || edge === "fail") return { turn, check: rolled, saved: passed };
  const { passed: saved, ...helped } = inspire(turn, rolled, rolled.dc, rng);
  return { ...helped, saved };
}

/** The enemy at `index` hurts the hero: they save, or its hits land on them. */
function harm(game: GameData, before: Turn, index: number, source: Source, effect: Harm, rng: Rng): Turn {
  const enemy = before.enemies[index];
  const power = enemy && powerOf(game, enemy, source, effect);
  if (!enemy || !power || before.character.hp <= 0) return before;
  const target = before.character.name;
  if (effect.save === undefined) {
    const hits = source.ref === "spell" ? hitsAt(game, lookup(game, "spells", source.id), effect, casterLevel(enemy)) : (effect.hits ?? 1);
    let now = before;
    for (let n = 0; n < hits && now.character.hp > 0; n++) now = strike(game, now, index, source, effect, power, rng);
    return now;
  }
  const names = { hero: nameOf(enemy) };
  const said = say(before, source.ref === "spell" ? msg("battle.spell.cast", { ...names, spell: source }, "bad") : msg("battle.skill.harm", { ...names, skill: source, target }, "bad"));
  const dc = saveDc(game, enemy, effect.dcStat);
  const { turn, check, saved } = heroSaves(game, said, effect.save, dc, rng, helpAgainst(game, before, source));
  const diceRoll = rollDice(rng, power);
  if (saved && effect.onSave === "none") return say(turn, msg("battle.spell.saved", { target, ...check }, "good"));
  const full = Math.max(diceRoll, 0);
  const damage = saved ? Math.floor(full / 2) : full;
  const params = { target, damage, ...check, dice: formatDice(power), diceRoll };
  const told = say(turn, msg(saved ? "battle.spell.half" : "battle.spell.burst", params, saved ? "warn" : "bad"));
  return land(game, told, index, source, effect, damage, rng, { share: saved ? 0.5 : 1 }, { save: effect.save, dc, saved });
}

/** One hit that rolls to attack the hero, or that always lands. */
function strike(game: GameData, start: Turn, index: number, source: Source, effect: Harm, power: Dice, rng: Rng): Turn {
  let before = start;
  const enemy = before.enemies[index];
  if (!enemy) return before;
  const names = { attacker: nameOf(enemy), target: before.character.name, spell: source };
  if (effect.roll !== "attack") {
    const damage = rollDice(rng, power);
    return land(game, say(before, msg("battle.spell.hit", { ...names, damage, dice: formatDice(power), diceRoll: damage }, "bad")), index, source, effect, damage, rng);
  }
  const conditions = conditionAdvantage(game, before.effects.conditions[index] ?? [], before.effects.heroConditions, true);
  let { check, result } = rollAttack(game, rng, enemy.attack.bonus, heroArmor(game, before), undefined, conditions);
  before = endByAttack(game, before, "hero");
  if (result === "hit") {
    const cut = cutRoll(game, before, enemy, check, rng);
    ({ turn: before, check } = cut);
    if (cut.missed) result = "miss";
  }
  if (result === "miss") return say(before, msg("battle.spell.miss", { ...names, ...check }, "good"));
  const dice = result === "crit" ? critDice(power) : power;
  const damage = rollDice(rng, dice);
  const params = { ...names, damage, ...check, dice: formatDice(dice), diceRoll: damage };
  return land(game, say(before, msg("battle.spell.strike", params, "bad")), index, source, effect, damage, rng, { crit: result === "crit" });
}

/** The save the hero has just made or failed against the damage of a skill or a spell. */
interface Save {
  save: SaveKey;
  dc: number;
  saved: boolean;
}

/** Damage already rolled and said lands on the hero, with its extra parts rolled as `parts` say; then what the source does when it hits. */
function land(game: GameData, before: Turn, index: number, source: Source, { damageType, extraDamage }: Harm, rolled: number, rng: Rng, parts: PartRoll = {}, save?: Save): Turn {
  const hurt = hurtHero(game, before, rolled, damageType);
  const turn = extraParts(game, hurt.turn, "hero", extraDamage, rng, parts);
  return effectsOf(game, source).filter((effect) => momentOf(effect) === "hit").reduce((now, effect) => {
    if (effect.do === "heal" && effect.when === "hit") return drain(game, now, index, hurt.lost * effect.share);
    return effect.do === "condition" && now.character.hp > 0 && !save?.saved ? curse(game, now, index, source, effect, rng, save) : now;
  }, turn);
}

/** The enemy at `index` gets back a part of what the hero really lost. */
function drain(game: GameData, before: Turn, index: number, amount: number): Turn {
  const enemy = before.enemies[index];
  const { turn, hp } = healEnemy(game, before, index, amount);
  return enemy && hp > 0 ? say(turn, msg("battle.spell.drain", { hero: nameOf(enemy), hp }, "bad")) : turn;
}

/** The hero gets a condition, unless they save. `after`: they failed this save against the damage, which ends the condition too. */
function curse(game: GameData, before: Turn, index: number, source: Source, { condition, save, dcStat }: Inflict, rng: Rng, after?: Save): Turn {
  const enemy = before.enemies[index];
  const target = before.character.name;
  if (!enemy || before.character.hp <= 0 || heroHas(before, condition) || heroImmune(game, before, condition)) return before;
  if (save === undefined) return say(withCondition(before, "hero", condition, true, { ...(after && { save: after.save, dc: after.dc }), turns: 0 }), msg("battle.condition.start", { target, condition }, "bad"));
  const best = bestSave(game, before, "hero", save);
  if (best === undefined) return before;
  const { turn, check, saved } = heroSaves(game, before, best, saveDc(game, enemy, dcStat), rng, helpAgainst(game, before, source));
  const isSpell = source.ref === "spell";
  if (saved) return say(turn, msg(isSpell ? "battle.spell.resist" : "battle.condition.resist", { target, condition, ...check }, "good"));
  // The same save, against the same DC, ends it.
  return say(withCondition(turn, "hero", condition, true, { save: best, dc: check.dc, turns: 0 }), isSpell ? msg("battle.spell.condition", { hero: nameOf(enemy), target, condition, ...check }, "bad") : msg("battle.condition.gain", { target, condition, ...check }, "bad"));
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
