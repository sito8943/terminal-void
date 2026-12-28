import { d20 } from "../dice";
import type { GameData } from "../game-data";
import type { Rng } from "../rng";
import type { BattlePhase, Character, Enemy, Message } from "../types";
import { DEFAULT_ADVANTAGE } from "./constants";
import type { Advantage, AttackOutcome, D20Roll, Turn } from "./types";

/** The battle as the hero's move finds it. */
export const openTurn = (character: Character, { enemies, order, budget, effects, spar }: Omit<BattlePhase, "kind">): Turn => ({
  character, enemies, order, budget, effects, ...(spar && { spar }), messages: [], log: [],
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

/** A d20 with the game's advantage or disadvantage. The caller adds `flat`, if there is one, to its bonus. */
export function rollD20({ rules }: GameData, rng: Rng, advantage: Advantage = 0): D20Roll {
  const roll = d20(rng);
  if (advantage === 0) return { roll, other: 0, advantage };
  const rule = rules.advantage ?? DEFAULT_ADVANTAGE;
  if ("bonus" in rule) return { roll, other: 0, flat: rule.bonus * advantage, advantage };
  const all = [roll, ...Array.from({ length: rule.dice - 1 }, () => d20(rng))].toSorted((a, b) => (b - a) * advantage);
  const [kept = roll, ...rest] = all;
  return { roll: kept, other: rest[0] ?? 0, ...(rest.length > 1 && { others: rest.join(", ") }), advantage };
}

/** d20 + bonus against AC. A 1 always misses and a `crit` always hits. */
export function rollAttack(
  game: GameData,
  rng: Rng,
  ownBonus: number,
  ac: number,
  crit = game.rules.critRoll,
  advantage: Advantage = 0,
): AttackOutcome {
  const d = rollD20(game, rng, advantage);
  const bonus = ownBonus + (d.flat ?? 0);
  const hits = d.roll > game.rules.fumbleRoll && d.roll + bonus >= ac;
  return { check: { ...d, bonus, ac, crit }, result: d.roll >= crit ? "crit" : hits ? "hit" : "miss" };
}
