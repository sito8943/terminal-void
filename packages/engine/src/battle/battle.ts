import { applyItem } from "../character";
import { FLEE_TARGET } from "../data";
import { d20, formatDice } from "../dice";
import { line, msg, nameOf, ref } from "../messages";
import type { Rng } from "../rng";
import type { StepResult } from "../step/types";
import type { Character, Enemy, GameState, Message } from "../types";
import type { Turn } from "./types";
import { enemyStrike, heroStrike, playRound, record, resolve, rollInitiative, say, show } from "./utils";

const newTurn = (character: Character, enemy: Enemy): Turn => ({ character, enemy, messages: [], log: [] });

/**
 * Starts a battle after the intro messages. A surprise attack gives the enemy a free strike
 * before initiative is rolled.
 */
export function startBattle(
  state: GameState,
  c: Character,
  enemy: Enemy,
  rng: Rng,
  opts: { surprise: boolean; intro: Message[] },
): StepResult {
  let turn = show(newTurn(c, enemy), ...opts.intro);
  turn = record(turn, msg("log.started", { hero: c.name, enemy: nameOf(enemy), level: enemy.level }));
  if (opts.surprise) turn = enemyStrike(turn, rng);
  if (turn.character.hp <= 0) return resolve(state, turn, false);
  const init = rollInitiative(turn, rng);
  return resolve(state, init.turn, init.heroFirst);
}

export function attack(state: GameState, c: Character, enemy: Enemy, heroFirst: boolean, rng: Rng): StepResult {
  return playRound(state, newTurn(c, enemy), heroFirst, heroStrike, rng);
}

/** Drinks the first potion. With no potions, nothing happens (no round is played). */
export function battlePotion(state: GameState, c: Character, enemy: Enemy, heroFirst: boolean, rng: Rng): StepResult {
  if (!c.inventory.some((i) => i.type === "potion")) return { state, messages: [line("battle.noPotions", "warn")] };

  const drink = (t: Turn, r: Rng): Turn => {
    const index = t.character.inventory.findIndex((i) => i.type === "potion");
    const potion = t.character.inventory[index];
    if (!potion) return t;
    const { character: healed, hpRoll } = applyItem(t.character, potion, r);
    const character = { ...healed, inventory: t.character.inventory.filter((_, i) => i !== index) };
    const hp = character.hp - t.character.hp;
    const dice = potion.effect.hp ? formatDice(potion.effect.hp) : "";
    const message = msg("battle.potion", { hero: c.name, item: ref("item", potion.id), hp, dice, diceRoll: hpRoll });
    return say({ ...t, character }, message);
  };
  return playRound(state, newTurn(c, enemy), heroFirst, drink, rng);
}

/** d20 ≥ FLEE_TARGET escapes; otherwise the round goes on. */
export function flee(state: GameState, c: Character, enemy: Enemy, heroFirst: boolean, rng: Rng): StepResult {
  const names = { hero: c.name, enemy: nameOf(enemy) };
  const run = (t: Turn, r: Rng): Turn => {
    const roll = d20(r);
    if (roll < FLEE_TARGET) {
      return record(show(t, msg("battle.fleeFailed", { roll, target: FLEE_TARGET })), msg("log.fleeFailed", names));
    }
    const escaped = show(t, msg("battle.flee.1", { roll, target: FLEE_TARGET }, "warn"), line("battle.flee.2", "warn"));
    return { ...record(escaped, msg("log.fled", names)), escaped: true };
  };
  return playRound(state, newTurn(c, enemy), heroFirst, run, rng);
}
