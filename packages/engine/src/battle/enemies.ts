// What enemies do on their turns, and the hero's automatic reactions to it.

import { takeDamage } from "../character";
import { critDice, d20, formatDice, rollDice } from "../dice";
import { lookup, type GameData } from "../game-data";
import { msg, nameOf, ref } from "../messages";
import type { Rng } from "../rng";
import { enemySkill, knownEffects } from "../skills/utils";
import { spellsOf } from "../spells";
import { armorClass, spellDc } from "../stats";
import type { Enemy, EnemySkill } from "../types";
import { createGroup } from "./group";
import type { Advantage, Turn } from "./types";
import { rollAttack, say, spend, withEffects } from "./utils";

/** The first shield spell the hero can raise that turns this hit into a miss, or null. */
function shieldFor(game: GameData, turn: Turn, total: number, ac: number): { key: string; ac: number; cost: number } | null {
  const { character: c, budget, effects } = turn;
  if (!effects.reactions || !budget.reaction) return null;
  const shields = spellsOf(game, c).flatMap((key) => {
    const { shield, cost } = lookup(game, "spells", key);
    return shield ? [{ key, ac: shield.ac, cost }] : [];
  });
  return shields.find((s) => total < ac + s.ac && c.mp >= s.cost) ?? null;
}

/** One attack on the hero. Returns whether it hit. */
function enemyAttack(game: GameData, before: Turn, enemy: Enemy, advantage: Advantage, rng: Rng): { turn: Turn; hit: boolean } {
  let turn = before;
  const c = turn.character;
  const names = { attacker: nameOf(enemy), target: c.name };
  const { bonus, damage: power } = enemy.attack;
  const ac = armorClass(c) + turn.effects.shield;
  const { check, result } = rollAttack(game, rng, bonus, ac, undefined, advantage);
  const shield = result === "hit" ? shieldFor(game, turn, check.roll + bonus, ac) : null;

  if (shield) {
    const { key, cost } = shield;
    turn = spend(withEffects({ ...turn, character: { ...c, mp: c.mp - cost } }, { shield: shield.ac }), { reaction: false });
    turn = say(turn, msg("battle.spell.shield", { hero: c.name, spell: ref("spell", key), ac: shield.ac, cost }, "good"));
    return { turn: say(turn, msg("battle.miss", { ...names, ...check, ac: ac + shield.ac }, "warn")), hit: false };
  }
  if (result === "miss") return { turn: say(turn, msg("battle.miss", { ...names, ...check }, "warn")), hit: false };

  const dice = result === "crit" ? critDice(power) : power;
  const total = rollDice(rng, dice);
  const soften = turn.effects.reactions && turn.budget.reaction ? knownEffects(game, c, "softenHit")[0]?.effect : undefined;
  if (soften) {
    const params = { hero: c.name, attacker: nameOf(enemy), share: soften.takes };
    turn = say(spend(turn, { reaction: false }), msg("battle.skill.dodge", params, "good"));
  }
  const damage = soften ? Math.floor(total * soften.takes) : total;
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

/** The first skill with this cost that the enemy at `index` can use now. */
function readySkill(game: GameData, turn: Turn, index: number, cost: EnemySkill["cost"]): EnemySkill | undefined {
  const enemy = turn.enemies[index];
  const used = turn.effects.enemyUsed[index] ?? {};
  return enemy?.skills
    ?.map((key) => enemySkill(game, key))
    .find((skill) => skill.cost === cost && (used[skill.id] ?? 0) < (skill.uses ?? Infinity) && enemy.hp <= enemy.maxHp * (skill.below ?? 1));
}

/** The ones called act after everyone else, from the next round. */
function summon(game: GameData, turn: Turn, caller: Enemy, skill: string, keys: readonly string[]): Turn {
  const called = createGroup(game, keys);
  const joined = { ...turn, enemies: [...turn.enemies, ...called], order: [...turn.order, ...called.map((_, i) => turn.enemies.length + i)] };
  return say(joined, msg("boss.raises", { enemy: nameOf(caller), skill: ref("enemySkill", skill), enemies: called.map(nameOf) }, "bad"));
}

/** The enemy at `index` uses its skill: every block of it, in order. */
function useEnemySkill(game: GameData, before: Turn, index: number, enemy: Enemy, { id, effects }: EnemySkill): Turn {
  const own = before.effects.enemyUsed[index] ?? {};
  const turn = withEffects(before, { enemyUsed: { ...before.effects.enemyUsed, [index]: { ...own, [id]: (own[id] ?? 0) + 1 } } });
  return effects.reduce((now, effect) => {
    switch (effect.do) {
      case "summon":
        return summon(game, now, enemy, id, effect.enemies);
    }
  }, turn);
}

/** The enemy at `index` takes its whole turn. */
export function enemyTurn(game: GameData, before: Turn, index: number, rng: Rng): Turn {
  const enemy = before.enemies[index];
  if (!enemy || enemy.hp <= 0) return before;
  let turn = regenerate(before, index, enemy);
  if (turn.effects.asleep[index]) return sleepOn(game, turn, index, enemy, rng);
  const bonus = readySkill(game, turn, index, "bonus");
  if (bonus) turn = useEnemySkill(game, turn, index, enemy, bonus);
  const action = readySkill(game, turn, index, "action");
  if (action) return useEnemySkill(game, turn, index, enemy, action);

  const wary = knownEffects(game, turn.character, "guardAfterHit").length > 0;
  let wasHit = false;
  for (let n = 0; n < enemy.attack.count && turn.character.hp > 0; n++) {
    const advantage = turn.effects.hidden || (wary && wasHit) ? -1 : 0;
    const attack = enemyAttack(game, turn, enemy, advantage, rng);
    turn = attack.turn;
    wasHit ||= attack.hit;
  }
  return turn;
}
