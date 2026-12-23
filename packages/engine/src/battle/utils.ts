import { CRIT_ROLL, FUMBLE_ROLL } from "../data";
import { d20 } from "../dice";
import { msg, nameOf } from "../messages";
import type { Rng } from "../rng";
import type { BattlePhase, Character, Enemy, Message } from "../types";
import type { Advantage, AttackOutcome, D20Roll, Turn } from "./types";

/** The battle as the hero's move finds it. */
export const openTurn = (character: Character, { enemies, order, budget, effects }: Omit<BattlePhase, "kind">): Turn => ({
  character, enemies, order, budget, effects, messages: [], log: [],
});

/** Shows a message and writes it to the battle log. */
export const say = (turn: Turn, message: Message): Turn => ({
  ...turn,
  messages: [...turn.messages, message],
  log: [...turn.log, message],
});

/** Shows a message without logging it. */
export const show = (turn: Turn, ...messages: Message[]): Turn => ({ ...turn, messages: [...turn.messages, ...messages] });

/** Logs an entry without showing it. */
export const record = (turn: Turn, entry: Message): Turn => ({ ...turn, log: [...turn.log, entry] });

export const withEffects = (turn: Turn, effects: Partial<Turn["effects"]>): Turn => ({ ...turn, effects: { ...turn.effects, ...effects } });

export const spend = (turn: Turn, budget: Partial<Turn["budget"]>): Turn => ({ ...turn, budget: { ...turn.budget, ...budget } });

/** Enemies still standing. */
export const alive = (enemies: readonly Enemy[]): Enemy[] => enemies.filter((e) => e.hp > 0);

/** Position of the first enemy standing (-1 if none). */
export const firstAlive = (enemies: readonly Enemy[]): number => enemies.findIndex((e) => e.hp > 0);

export const isStanding = (enemies: readonly Enemy[], index: number): boolean => (enemies[index]?.hp ?? 0) > 0;

export const goesOn = (t: Turn): boolean => !t.escaped && t.character.hp > 0 && alive(t.enemies).length > 0;

export function rollD20(rng: Rng, advantage: Advantage = 0): D20Roll {
  const first = d20(rng);
  if (advantage === 0) return { roll: first, other: 0, advantage };
  const second = d20(rng);
  const [low, high] = first < second ? [first, second] : [second, first];
  return advantage > 0 ? { roll: high, other: low, advantage } : { roll: low, other: high, advantage };
}

/** d20 + bonus against AC. A 1 always misses and a `crit` always hits. */
export function rollAttack(rng: Rng, bonus: number, ac: number, crit = CRIT_ROLL, advantage: Advantage = 0): AttackOutcome {
  const d = rollD20(rng, advantage);
  const hits = d.roll !== FUMBLE_ROLL && d.roll + bonus >= ac;
  return { check: { ...d, bonus, ac, crit }, result: d.roll >= crit ? "crit" : hits ? "hit" : "miss" };
}

/** Takes HP from the enemy at `index`, wakes it up, and says so if it falls. */
export function hurtEnemy(turn: Turn, index: number, damage: number): Turn {
  const enemy = turn.enemies[index];
  if (!enemy || enemy.hp <= 0 || damage <= 0) return turn;
  const hurt = { ...enemy, hp: Math.max(enemy.hp - damage, 0) };
  const next = { ...turn, enemies: turn.enemies.map((e, i) => (i === index ? hurt : e)) };
  if (hurt.hp <= 0) return show(next, msg("battle.victory", { enemy: nameOf(enemy) }, "good"));
  if (!turn.effects.asleep[index]) return next;
  return say(withEffects(next, { asleep: { ...turn.effects.asleep, [index]: false } }), msg("battle.wakes", { enemy: nameOf(enemy) }));
}
