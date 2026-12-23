// What enemies do on their turns, and the hero's automatic reactions to it.

import { takeDamage } from "../character";
import { critDice, d20, formatDice, rollDice } from "../dice";
import { lookup, type GameData } from "../game-data";
import { msg, nameOf } from "../messages";
import type { Rng } from "../rng";
import { skillsOf } from "../skills";
import { spellsOf } from "../spells";
import { armorClass, spellDc } from "../stats";
import type { Enemy } from "../types";
import { createGroup } from "./group";
import type { Advantage, Turn } from "./types";
import { rollAttack, say, spend, withEffects } from "./utils";

/** Shield goes up by itself when it turns this hit into a miss. */
function canShield(game: GameData, turn: Turn, total: number, ac: number): boolean {
  const { character: c, budget, effects } = turn;
  return effects.reactions && budget.reaction && total < ac + game.rules.shieldAc && spellsOf(game, c).includes("shield") && c.mp >= lookup(game, "spells", "shield").cost;
}

/** One attack on the hero. Returns whether it hit. */
function enemyAttack(game: GameData, before: Turn, enemy: Enemy, advantage: Advantage, rng: Rng): { turn: Turn; hit: boolean } {
  const { shieldAc, dodgeDamage } = game.rules;
  let turn = before;
  const c = turn.character;
  const names = { attacker: nameOf(enemy), target: c.name };
  const { bonus, damage: power } = enemy.attack;
  const ac = armorClass(c) + (turn.effects.shielded ? shieldAc : 0);
  const { check, result } = rollAttack(game, rng, bonus, ac, undefined, advantage);

  if (result === "hit" && canShield(game, turn, check.roll + bonus, ac)) {
    const { cost } = lookup(game, "spells", "shield");
    turn = spend(withEffects({ ...turn, character: { ...c, mp: c.mp - cost } }, { shielded: true }), { reaction: false });
    turn = say(turn, msg("battle.spell.shield", { hero: c.name, ac: shieldAc, cost }, "good"));
    return { turn: say(turn, msg("battle.miss", { ...names, ...check, ac: ac + shieldAc }, "warn")), hit: false };
  }
  if (result === "miss") return { turn: say(turn, msg("battle.miss", { ...names, ...check }, "warn")), hit: false };

  const dice = result === "crit" ? critDice(power) : power;
  const total = rollDice(rng, dice);
  const dodges = turn.effects.reactions && turn.budget.reaction && skillsOf(game, c).includes("uncanny_dodge");
  if (dodges) turn = say(spend(turn, { reaction: false }), msg("battle.skill.dodge", { hero: c.name, attacker: nameOf(enemy) }, "good"));
  const damage = dodges ? Math.floor(total * dodgeDamage) : total;
  const params = { ...names, damage, plus: 0, ...check, dice: formatDice(dice), diceRoll: total };
  const message = result === "crit" ? msg("battle.crit", params, "warn") : msg("battle.hit", params);
  return { turn: { ...say(turn, message), character: takeDamage(turn.character, damage) }, hit: true };
}

/** Enemies that regenerate recover HP before acting, unless fire hurt them since their last turn. */
function regenerate(turn: Turn, index: number, enemy: Enemy): Turn {
  if (!enemy.regenerates) return turn;
  if (turn.effects.burned[index]) {
    const burned = { ...turn.effects.burned, [index]: false };
    return say(withEffects(turn, { burned }), msg("battle.burned", { enemy: nameOf(enemy) }, "good"));
  }
  const hp = Math.min(enemy.regenerates, enemy.maxHp - enemy.hp);
  if (hp <= 0) return turn;
  const enemies = turn.enemies.map((e, i) => (i === index ? { ...e, hp: e.hp + hp } : e));
  return say({ ...turn, enemies }, msg("battle.regenerates", { enemy: nameOf(enemy), hp }, "warn"));
}

/** A sleeping enemy loses its turn, then saves again to wake up. */
function sleepOn(game: GameData, turn: Turn, index: number, enemy: Enemy, rng: Rng): Turn {
  const next = say(turn, msg("battle.asleep", { enemy: nameOf(enemy) }));
  if (d20(rng) + enemy.saves.wis < spellDc(game, turn.character)) return next;
  return say(withEffects(next, { asleep: { ...next.effects.asleep, [index]: false } }), msg("battle.wakes", { enemy: nameOf(enemy) }));
}

/** The dead it raises act after everyone else, from the next round. */
function raiseDead(game: GameData, turn: Turn, boss: Enemy): Turn {
  const dead = createGroup(game, game.bossSummons);
  const raised = withEffects(
    { ...turn, enemies: [...turn.enemies, ...dead], order: [...turn.order, ...dead.map((_, i) => turn.enemies.length + i)] },
    { raised: true },
  );
  return say(raised, msg("boss.raises", { enemy: nameOf(boss), enemies: dead.map(nameOf) }, "bad"));
}

/** The enemy at `index` takes its whole turn. */
export function enemyTurn(game: GameData, before: Turn, index: number, rng: Rng): Turn {
  const enemy = before.enemies[index];
  if (!enemy || enemy.hp <= 0) return before;
  let turn = regenerate(before, index, enemy);
  if (turn.effects.asleep[index]) return sleepOn(game, turn, index, enemy, rng);
  if (enemy.boss && !turn.effects.raised && enemy.hp <= enemy.maxHp * game.rules.bossSummonBelow) return raiseDead(game, turn, enemy);

  const wary = skillsOf(game, turn.character).includes("multiattack_defense");
  let wasHit = false;
  for (let n = 0; n < enemy.attack.count && turn.character.hp > 0; n++) {
    const advantage = turn.effects.hidden || (wary && wasHit) ? -1 : 0;
    const attack = enemyAttack(game, turn, enemy, advantage, rng);
    turn = attack.turn;
    wasHit ||= attack.hit;
  }
  return turn;
}
