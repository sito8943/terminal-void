import { applyItem } from "../character";
import { rollCheck } from "../checks";
import { FLEE_TARGET, SKILLS, SPELLS, type SkillKey, type SpellKey } from "../data";
import { d20, formatDice } from "../dice";
import { fail, line, msg, namesOf, ref } from "../messages";
import type { Rng } from "../rng";
import { skillError } from "../skills";
import { spellError } from "../spells";
import type { StepResult } from "../step/types";
import type { BattlePhase, Character, Enemy, GameState, Message, Spell } from "../types";
import type { Turn } from "./types";
import { NO_EFFECTS } from "./constants";
import { alive, castSpell, enemyStrike, firstAlive, heroStrike, playRound, record, resolve, rollInitiative, say, show, skillMove } from "./utils";

const newTurn = (character: Character, enemies: Enemy[], effects = NO_EFFECTS): Turn => ({ character, enemies, effects, messages: [], log: [] });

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

/** An ambush: the hero may spot it in time (skill check); if not, the enemies start with a surprise attack. */
export function ambush(state: GameState, c: Character, enemies: Enemy[], rng: Rng, intro: Message[]): StepResult {
  const { success, ...check } = rollCheck(c, "spot", rng);
  const spotted = success ? msg("check.spot.success", check, "good") : msg("check.spot.fail", check, "bad");
  return startBattle(state, c, enemies, rng, { surprise: !success, intro: [...intro, spotted] });
}

/** Attacks the enemy at `target` (default: the first one standing). A bad target plays no round. */
export function attack(
  state: GameState,
  c: Character,
  battle: BattlePhase,
  target: number | undefined,
  rng: Rng,
): StepResult {
  const index = target ?? firstAlive(battle.enemies);
  if (!((battle.enemies[index]?.hp ?? 0) > 0)) return fail(state, line("error.noTarget", "error"));
  return playRound(state, newTurn(c, battle.enemies, battle.effects), battle.heroFirst, (t, r) => heroStrike(t, index, r), rng);
}

/** Casts a known spell, if possible (see spellError). Free ones (Shield) don't play a round. */
export function cast(
  state: GameState,
  c: Character,
  battle: BattlePhase,
  spell: SpellKey,
  target: number | undefined,
  rng: Rng,
): StepResult {
  const index = target ?? firstAlive(battle.enemies);
  const error = spellError(c, battle, spell, index);
  if (error) return fail(state, error);
  const { free }: Spell = SPELLS[spell];
  const move = (t: Turn, r: Rng): Turn => castSpell(t, spell, index, r);
  const turn = newTurn(c, battle.enemies, battle.effects);
  return free ? resolve(state, move(turn, rng), battle.heroFirst) : playRound(state, turn, battle.heroFirst, move, rng);
}

/** Uses a class skill. Free ones (Second Wind, Hunter's Mark) don't play a round, so the hero still acts. */
export function useSkill(
  state: GameState,
  c: Character,
  battle: BattlePhase,
  skill: SkillKey,
  target: number | undefined,
  rng: Rng,
): StepResult {
  const index = target ?? firstAlive(battle.enemies);
  const error = skillError(c, battle, skill, index);
  if (error) return fail(state, error);
  const move = (t: Turn, r: Rng): Turn => skillMove(t, skill, index, r);
  const turn = newTurn(c, battle.enemies, battle.effects);
  return SKILLS[skill].free ? resolve(state, move(turn, rng), battle.heroFirst) : playRound(state, turn, battle.heroFirst, move, rng);
}

/** Drinks the first potion. With no potions, nothing happens (no round is played). */
export function battlePotion(state: GameState, c: Character, battle: BattlePhase, rng: Rng): StepResult {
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
  return playRound(state, newTurn(c, battle.enemies, battle.effects), battle.heroFirst, drink, rng);
}

/** d20 ≥ FLEE_TARGET escapes; otherwise the round goes on. */
export function flee(state: GameState, c: Character, battle: BattlePhase, rng: Rng): StepResult {
  const names = { hero: c.name, enemy: namesOf(alive(battle.enemies)) };
  const run = (t: Turn, r: Rng): Turn => {
    const roll = d20(r);
    if (roll < FLEE_TARGET) {
      return record(show(t, msg("battle.fleeFailed", { roll, target: FLEE_TARGET })), msg("log.fleeFailed", names));
    }
    const escaped = show(t, msg("battle.flee.1", { roll, target: FLEE_TARGET }, "warn"), line("battle.flee.2", "warn"));
    return { ...record(escaped, msg("log.fled", names)), escaped: true };
  };
  return playRound(state, newTurn(c, battle.enemies, battle.effects), battle.heroFirst, run, rng);
}
