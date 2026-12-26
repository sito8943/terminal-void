// The spells enemies cast at the hero, and the hero's saves against them.

import { casterLevel } from "../challenge";
import { raceOf } from "../character";
import { critDice, formatDice, rollDice } from "../dice";
import { lookup, type GameData } from "../game-data";
import { msg, nameOf, ref } from "../messages";
import type { Rng } from "../rng";
import { armorClass, enemySpellDc, heroSave } from "../stats";
import type { Dice, Enemy } from "../types";
import { healEnemy, hurtHero } from "./damage";
import { combine, conditionAdvantage, saveEdge } from "./conditions";
import { summon } from "./summon";
import type { Turn } from "./types";
import { rollAttack, rollD20, say, withEffects } from "./utils";

/** What each hit of an enemy's spell rolls: cantrips grow with its caster level (from its CR), as with heroes. */
function enemySpellDice(game: GameData, enemy: Enemy, key: string): Dice | null {
  const { power, cantrip } = lookup(game, "spells", key);
  if (!power || !cantrip) return power ?? null;
  return { ...power, count: power.count + game.rules.cantripLevels.filter((level) => casterLevel(enemy) >= level).length };
}

/** The first spell the enemy can cast at the hero now: not a reaction nor on itself, with the MP for it, and no sleep on a sleeping hero. */
export function readySpell(game: GameData, turn: Turn, enemy: Enemy): string | undefined {
  return enemy.spells?.find((key) => {
    const { reaction, target, cost, status, hp = 0 } = lookup(game, "spells", key);
    return !reaction && target !== "self" && (enemy.mp ?? 0) >= cost && enemy.hp > hp && !(status === "asleep" && turn.effects.heroAsleep > 0);
  });
}

/** Damage of a spell to the hero, once it is rolled, with its damage type. Drain heals the caster with a share of what the hero really lost. */
function spellDamage(game: GameData, before: Turn, index: number, key: string, rolled: number): Turn {
  const { damageType, drain: share } = lookup(game, "spells", key);
  const { turn, lost } = hurtHero(game, before, rolled, damageType);
  const enemy = turn.enemies[index];
  if (!share || !enemy) return turn;
  const healed = healEnemy(game, turn, index, lost * share);
  return healed.hp > 0 ? say(healed.turn, msg("battle.spell.drain", { hero: nameOf(enemy), hp: healed.hp }, "bad")) : turn;
}

/** One hit of a spell that rolls to attack the hero, or that always hits. */
function spellHit(game: GameData, before: Turn, index: number, key: string, rng: Rng): Turn {
  const enemy = before.enemies[index];
  const power = enemy && enemySpellDice(game, enemy, key);
  if (!enemy || !power) return before;
  const c = before.character;
  const names = { attacker: nameOf(enemy), target: c.name, spell: ref("spell", key) };
  if (lookup(game, "spells", key).roll === "none") {
    const damage = rollDice(rng, power);
    return spellDamage(game, say(before, msg("battle.spell.hit", { ...names, damage, dice: formatDice(power), diceRoll: damage }, "bad")), index, key, damage);
  }
  const conditions = conditionAdvantage(game, before.effects.conditions[index] ?? [], before.effects.heroConditions, true);
  const advantage = combine(before.effects.heroAsleep > 0 ? 1 : 0, conditions);
  const { check, result } = rollAttack(game, rng, enemy.attack.bonus, armorClass(game, c) + before.effects.shield, undefined, advantage);
  if (result === "miss") return say(before, msg("battle.spell.miss", { ...names, ...check }, "good"));
  const dice = result === "crit" ? critDice(power) : power;
  const damage = rollDice(rng, dice);
  const params = { ...names, damage, ...check, dice: formatDice(dice), diceRoll: damage };
  return spellDamage(game, say(before, msg("battle.spell.strike", params, "bad")), index, key, damage);
}

/**
 * The enemy at `index` casts a spell at the hero (see readySpell): pays the MP and HP (not when `free`, from a mechanic), then
 * calls others, rolls its hits, or the hero saves.
 */
export function enemySpell(game: GameData, before: Turn, index: number, key: string, rng: Rng, free = false): Turn {
  const enemy = before.enemies[index];
  if (!enemy) return before;
  const spell = lookup(game, "spells", key);
  const { roll, hits = 1, status } = spell;
  const [cost, hp] = free ? [0, 0] : [spell.cost, spell.hp ?? 0];
  let turn: Turn = { ...before, enemies: before.enemies.map((e, i) => (i === index ? { ...e, mp: Math.max((e.mp ?? 0) - cost, 0), hp: e.hp - hp } : e)) };
  if (hp) turn = say(turn, msg("battle.paysHp", { hero: nameOf(enemy), hp }, "good"));
  if (spell.summon) return summon(game, turn, enemy, ref("spell", key), spell.summon);
  if (roll === "attack" || roll === "none") {
    for (let n = 0; n < hits && turn.character.hp > 0; n++) turn = spellHit(game, turn, index, key, rng);
    return turn;
  }

  const c = turn.character;
  // The race may save better against magic: with advantage, and with a bonus of its own.
  const race = raceOf(game, c.race);
  // Its conditions may make it worse, or fail it (paralyzed against a DEX save).
  const edge = saveEdge(game, turn.effects.heroConditions, roll);
  const d = rollD20(game, rng, combine(race?.magicResistance ? 1 : 0, edge === "fail" ? 0 : edge));
  const check = { ...d, bonus: heroSave(game, c, roll) + (race?.spellSaves ?? 0) + (d.flat ?? 0), dc: enemySpellDc(game, enemy) };
  const saved = edge !== "fail" && check.roll + check.bonus >= check.dc;
  if (status) {
    if (saved) return say(turn, msg("battle.spell.resist", { target: c.name, ...check }, "good"));
    return say(withEffects(turn, { heroAsleep: check.dc, sleptTurns: 0 }), msg("battle.spell.sleep", { hero: nameOf(enemy), target: c.name, ...check }, "bad"));
  }
  const power = enemySpellDice(game, enemy, key);
  if (!power) return turn;
  const diceRoll = rollDice(rng, power);
  turn = say(turn, msg("battle.spell.cast", { hero: nameOf(enemy), spell: ref("spell", key) }, "bad"));
  const damage = saved ? Math.floor(diceRoll / 2) : diceRoll;
  const params = { target: c.name, damage, ...check, dice: formatDice(power), diceRoll };
  turn = say(turn, msg(saved ? "battle.spell.half" : "battle.spell.burst", params, saved ? "warn" : "bad"));
  return spellDamage(game, turn, index, key, damage);
}
