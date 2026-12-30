// The spells enemies cast at the hero, and the hero's saves against them.

import { casterLevel } from "../challenge";
import { raceOf } from "../character";
import { critDice, formatDice, rollDice } from "../dice";
import { lookup, type GameData } from "../game-data";
import { msg, nameOf, ref } from "../messages";
import type { Rng } from "../rng";
import type { EffectOf } from "../skills/types";
import { effectDice, enemyUser } from "../skills/utils";
import { enemySpellDc, heroSave } from "../stats";
import { cantripSteps, spellCondition } from "../spells/utils";
import type { Condition, Dice, Enemy, SaveKey } from "../types";
import { extraParts, healEnemy, hurtHero, type PartRoll } from "./damage";
import { keepFocus, wasHurt } from "./concentration";
import { heroAnswer, heroArmor } from "./hero";
import { inspire } from "./inspire";
import { combine, conditionAdvantage, endByAttack, enemySkillDc, heroHas, saveEdge, withCondition } from "./conditions";
import { cutRoll } from "./reactions";
import { roomFor, summon } from "./summon";
import type { Advantage, Turn } from "./types";
import { rollAttack, rollD20, say } from "./utils";

/** What each hit of an enemy's spell rolls: cantrips grow with its caster level (from its CR), as with heroes. */
function enemySpellDice(game: GameData, enemy: Enemy, key: string): Dice | null {
  const { power, cantrip } = lookup(game, "spells", key);
  if (!power || cantrip !== true) return power ?? null;
  return { ...power, count: power.count + cantripSteps(game, casterLevel(enemy)) };
}

/** The hero never gets it: their race's immunities. */
const heroImmune = (game: GameData, turn: Turn, condition: Condition): boolean => raceOf(game, turn.character.race)?.conditionImmunities?.includes(condition) === true;

/** The first spell the enemy can cast at the hero now: not a reaction nor on itself, with the MP for it, and no condition the hero has or never gets. */
export function readySpell(game: GameData, turn: Turn, enemy: Enemy): string | undefined {
  return enemy.spells?.find((key) => {
    const spell = lookup(game, "spells", key);
    const { reaction, target, cost, hp = 0 } = spell;
    const condition = spellCondition(spell);
    return !reaction && target !== "self" && !(spell.summon && roomFor(turn) === 0) && (enemy.mp ?? 0) >= cost && enemy.hp > hp && !(condition && !spell.power && (heroHas(turn, condition) || heroImmune(game, turn, condition)));
  });
}

/**
 * Damage of a spell to the hero, once it is rolled, with its damage type, then its extra damage rolled as `parts` say. Drain heals
 * the caster with a share of what the hero really lost to the spell's own type.
 */
function spellDamage(game: GameData, before: Turn, index: number, key: string, rolled: number, rng: Rng, parts: PartRoll = {}): Turn {
  const { damageType, drain: share, extraDamage } = lookup(game, "spells", key);
  const hurt = hurtHero(game, before, rolled, damageType);
  const { lost } = hurt;
  const turn = extraParts(game, hurt.turn, "hero", extraDamage, rng, parts);
  const enemy = turn.enemies[index];
  if (!share || !enemy) return turn;
  const healed = healEnemy(game, turn, index, lost * share);
  return healed.hp > 0 ? say(healed.turn, msg("battle.spell.drain", { hero: nameOf(enemy), hp: healed.hp }, "bad")) : turn;
}

/** One hit of a spell that rolls to attack the hero, or that always hits. */
function spellHit(game: GameData, start: Turn, index: number, key: string, rng: Rng): Turn {
  let before = start;
  const enemy = before.enemies[index];
  const power = enemy && enemySpellDice(game, enemy, key);
  if (!enemy || !power) return before;
  const c = before.character;
  const names = { attacker: nameOf(enemy), target: c.name, spell: ref("spell", key) };
  if (lookup(game, "spells", key).roll === "none") {
    const damage = rollDice(rng, power);
    return spellDamage(game, say(before, msg("battle.spell.hit", { ...names, damage, dice: formatDice(power), diceRoll: damage }, "bad")), index, key, damage, rng);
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
  const hurt = spellDamage(game, say(before, msg("battle.spell.strike", params, "bad")), index, key, damage, rng, { crit: result === "crit" });
  const condition = spellCondition(lookup(game, "spells", key));
  if (condition === undefined || hurt.character.hp <= 0 || heroHas(hurt, condition) || heroImmune(game, hurt, condition)) return hurt;
  return say(withCondition(hurt, "hero", condition, true, { turns: 0 }), msg("battle.condition.start", { target: c.name, condition }, "bad"));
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

/** The enemy at `index` hurts the hero with a skill (D&D's Divine Spark): they save, against 8 + the modifier of its stat + its proficiency. They may answer it. */
export function enemyHarm(game: GameData, before: Turn, index: number, skill: string, effect: EffectOf<"damage">, rng: Rng): Turn {
  const enemy = before.enemies[index];
  const power = enemy && effectDice(effect, enemyUser(enemy));
  if (!enemy || !power || before.character.hp <= 0) return before;
  const target = before.character.name;
  const said = say(before, msg("battle.skill.harm", { hero: nameOf(enemy), skill: ref("skill", skill), target }, "bad"));
  const { turn, check, saved } = heroSaves(game, said, effect.save, enemySkillDc(game, enemy, effect.dcStat), rng);
  if (saved && effect.onSave === "none") return say(turn, msg("battle.spell.saved", { target, ...check }, "good"));
  const diceRoll = rollDice(rng, power);
  const full = Math.max(diceRoll, 0);
  const damage = saved ? Math.floor(full / 2) : full;
  const params = { target, damage, ...check, dice: formatDice(power), diceRoll };
  const hurt = hurtHero(game, say(turn, msg(saved ? "battle.spell.half" : "battle.spell.burst", params, saved ? "warn" : "bad")), damage, effect.damageType).turn;
  const after = keepFocus(game, before, hurt, rng);
  return wasHurt(before, after) ? heroAnswer(game, after, index, rng) : after;
}

/** The enemy at `index` casts a spell at the hero (see castAtHero), who may answer it once if it hurt them. */
export function enemySpell(game: GameData, before: Turn, index: number, key: string, rng: Rng, free = false): Turn {
  const turn = keepFocus(game, before, castAtHero(game, before, index, key, rng, free), rng);
  return wasHurt(before, turn) ? heroAnswer(game, turn, index, rng) : turn;
}

/**
 * The enemy at `index` casts a spell at the hero (see readySpell): pays the MP and HP (not when `free`, from a mechanic), then
 * calls others, rolls its hits, or the hero saves.
 */
function castAtHero(game: GameData, before: Turn, index: number, key: string, rng: Rng, free: boolean): Turn {
  const enemy = before.enemies[index];
  if (!enemy) return before;
  const spell = lookup(game, "spells", key);
  const { roll, onSave } = spell;
  const hits = (spell.hits ?? 1) + (spell.cantrip === "hits" ? cantripSteps(game, casterLevel(enemy)) : 0);
  const condition = spellCondition(spell);
  const [cost, hp] = free ? [0, 0] : [spell.cost, spell.hp ?? 0];
  let turn: Turn = { ...before, enemies: before.enemies.map((e, i) => (i === index ? { ...e, mp: Math.max((e.mp ?? 0) - cost, 0), hp: e.hp - hp } : e)) };
  if (hp) turn = say(turn, msg("battle.paysHp", { hero: nameOf(enemy), hp }, "good"));
  if (spell.summon) return summon(game, turn, enemy, ref("spell", key), spell.summon);
  if (roll === "attack" || roll === "none") {
    for (let n = 0; n < hits && turn.character.hp > 0; n++) turn = spellHit(game, turn, index, key, rng);
    return turn;
  }

  const race = raceOf(game, turn.character.race);
  // The race may save better against magic: with advantage, and with a bonus of its own.
  const helped = heroSaves(game, turn, roll, enemySpellDc(game, enemy), rng, { edge: race?.magicResistance ? 1 : 0, bonus: race?.spellSaves ?? 0 });
  const { check, saved } = helped;
  ({ turn } = helped);
  const c = turn.character;
  if (condition) {
    if (saved) return say(turn, msg("battle.spell.resist", { target: c.name, condition, ...check }, "good"));
    // The same save, against the same DC, ends it.
    return say(withCondition(turn, "hero", condition, true, { save: roll, dc: check.dc, turns: 0 }), msg("battle.spell.condition", { hero: nameOf(enemy), target: c.name, condition, ...check }, "bad"));
  }
  const power = enemySpellDice(game, enemy, key);
  if (!power) return turn;
  const diceRoll = rollDice(rng, power);
  turn = say(turn, msg("battle.spell.cast", { hero: nameOf(enemy), spell: ref("spell", key) }, "bad"));
  if (saved && onSave === "none") return say(turn, msg("battle.spell.saved", { target: c.name, ...check }, "good"));
  const damage = saved ? Math.floor(diceRoll / 2) : diceRoll;
  const params = { target: c.name, damage, ...check, dice: formatDice(power), diceRoll };
  turn = say(turn, msg(saved ? "battle.spell.half" : "battle.spell.burst", params, saved ? "warn" : "bad"));
  return spellDamage(game, turn, index, key, damage, rng, { share: saved ? 0.5 : 1 });
}
