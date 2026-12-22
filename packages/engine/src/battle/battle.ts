import { applyItem } from "../character";
import { FLEE_TARGET, SPELLS, type SpellKey } from "../data";
import { d20, formatDice } from "../dice";
import { fail, line, msg, namesOf, ref } from "../messages";
import type { Rng } from "../rng";
import { spellsOf } from "../spells";
import { maxHp } from "../stats";
import type { StepResult } from "../step/types";
import type { Character, Enemy, GameState, Message } from "../types";
import type { Turn } from "./types";
import { alive, castSpell, enemyStrike, heroStrike, playRound, record, resolve, rollInitiative, say, show } from "./utils";

const newTurn = (character: Character, enemies: Enemy[]): Turn => ({ character, enemies, messages: [], log: [] });

/**
 * Starts a battle after the intro messages. A surprise attack gives one enemy (the first of the
 * group) a free strike before initiative is rolled.
 */
export function startBattle(
  state: GameState,
  c: Character,
  enemies: Enemy[],
  rng: Rng,
  opts: { surprise: boolean; intro: Message[] },
): StepResult {
  let turn = show(newTurn(c, enemies), ...opts.intro);
  turn = record(turn, msg("log.started", { hero: c.name, enemy: namesOf(enemies), level: enemies[0]?.level ?? c.level }));
  if (opts.surprise) turn = enemyStrike(turn, 0, rng);
  if (turn.character.hp <= 0) return resolve(state, turn, false);
  const init = rollInitiative(turn, rng);
  return resolve(state, init.turn, init.heroFirst);
}

/** Attacks the enemy at `target` (default: the first one standing). A bad target plays no round. */
export function attack(
  state: GameState,
  c: Character,
  enemies: Enemy[],
  heroFirst: boolean,
  target: number | undefined,
  rng: Rng,
): StepResult {
  const index = target ?? enemies.findIndex((e) => e.hp > 0);
  if (!((enemies[index]?.hp ?? 0) > 0)) return fail(state, line("error.noTarget", "error"));
  return playRound(state, newTurn(c, enemies), heroFirst, (t, r) => heroStrike(t, index, r), rng);
}

/** Casts a known spell. A bad target, too little MP or healing at full HP plays no round. */
export function cast(
  state: GameState,
  c: Character,
  enemies: Enemy[],
  heroFirst: boolean,
  spell: SpellKey,
  target: number | undefined,
  rng: Rng,
): StepResult {
  if (!spellsOf(c).includes(spell)) return fail(state, line("error.unknownSpell", "error"));
  const { cost, target: aim } = SPELLS[spell];
  if (c.mp < cost) return fail(state, msg("error.notEnoughMana", { cost }, "error"));
  if (aim === "self" && c.hp >= maxHp(c.stats, c.level)) return fail(state, line("inventory.hpFull", "warn"));
  const index = target ?? enemies.findIndex((e) => e.hp > 0);
  if (aim === "enemy" && !((enemies[index]?.hp ?? 0) > 0)) return fail(state, line("error.noTarget", "error"));
  return playRound(state, newTurn(c, enemies), heroFirst, (t, r) => castSpell(t, spell, index, r), rng);
}

/** Drinks the first potion. With no potions, nothing happens (no round is played). */
export function battlePotion(state: GameState, c: Character, enemies: Enemy[], heroFirst: boolean, rng: Rng): StepResult {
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
  return playRound(state, newTurn(c, enemies), heroFirst, drink, rng);
}

/** d20 ≥ FLEE_TARGET escapes; otherwise the round goes on. */
export function flee(state: GameState, c: Character, enemies: Enemy[], heroFirst: boolean, rng: Rng): StepResult {
  const names = { hero: c.name, enemy: namesOf(alive(enemies)) };
  const run = (t: Turn, r: Rng): Turn => {
    const roll = d20(r);
    if (roll < FLEE_TARGET) {
      return record(show(t, msg("battle.fleeFailed", { roll, target: FLEE_TARGET })), msg("log.fleeFailed", names));
    }
    const escaped = show(t, msg("battle.flee.1", { roll, target: FLEE_TARGET }, "warn"), line("battle.flee.2", "warn"));
    return { ...record(escaped, msg("log.fled", names)), escaped: true };
  };
  return playRound(state, newTurn(c, enemies), heroFirst, run, rng);
}
