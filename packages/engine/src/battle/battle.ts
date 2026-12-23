// The player's moves in battle. Each one checks that it is possible, pays for it and leaves the rest of the turn open.

import { applyItem } from "../character";
import { rollCheck } from "../checks";
import { d20, formatDice } from "../dice";
import type { GameData } from "../game-data";
import { fail, line, msg, namesOf, ref } from "../messages";
import type { Rng } from "../rng";
import { skillError } from "../skills";
import { spellError } from "../spells";
import { maxHp } from "../stats";
import type { StepResult } from "../step/types";
import type { BattlePhase, Character, Enemy, GameState, Message } from "../types";
import { FULL_BUDGET, NO_EFFECTS } from "./constants";
import { heroAttack, heroSkill, heroSpell } from "./hero";
import { resolve } from "./outcome";
import { afterMove, openRound, passTurn, rollInitiative } from "./rounds";
import type { BattleIntro, Targets } from "./types";
import { alive, firstAlive, isStanding, openTurn, record, say, show, spend, withEffects } from "./utils";

/** Starts a battle after the intro messages: initiative, and the turns of whoever is faster than the hero. */
export function startBattle(game: GameData, state: GameState, c: Character, enemies: Enemy[], rng: Rng, { surprised, intro }: BattleIntro): StepResult {
  const opened = show(openTurn(c, { enemies, order: ["hero"], budget: FULL_BUDGET, effects: NO_EFFECTS }), ...intro);
  const started = record(opened, msg("log.started", { hero: c.name, enemy: namesOf(enemies) }));
  return resolve(game, state, openRound(game, rollInitiative(started, surprised, rng), rng));
}

/** An ambush: the hero may spot it in time (skill check); if not, they are surprised. */
export function ambush(game: GameData, state: GameState, c: Character, enemies: Enemy[], rng: Rng, intro: Message[]): StepResult {
  const { success, ...check } = rollCheck(game, c, "spot", rng);
  const spotted = success ? msg("check.spot.success", check, "good") : msg("check.spot.fail", check, "bad");
  return startBattle(game, state, c, enemies, rng, { ...(!success && { surprised: "hero" }), intro: [...intro, spotted] });
}

/** One weapon attack on the enemy at `target` (default: the first one standing). */
export function attack(game: GameData, state: GameState, c: Character, battle: BattlePhase, target: number | undefined, rng: Rng): StepResult {
  const index = target ?? firstAlive(battle.enemies);
  if (!isStanding(battle.enemies, index)) return fail(state, line("error.noTarget", "error"));
  if (battle.budget.actions + battle.budget.attacks <= 0) return fail(state, line("error.noAction", "warn"));
  return afterMove(game, state, heroAttack(game, openTurn(c, battle), index, rng), rng);
}

/** Casts a known spell, if possible at every target (see spellError). */
export function cast(game: GameData, state: GameState, c: Character, battle: BattlePhase, spell: string, target: number | number[] | undefined, rng: Rng): StepResult {
  const [first = firstAlive(battle.enemies), ...rest] = [target ?? []].flat();
  const targets: Targets = [first, ...rest];
  const error = targets.map((index) => spellError(game, c, battle, spell, index)).find((e) => e !== null);
  return error ? fail(state, error) : afterMove(game, state, heroSpell(game, openTurn(c, battle), spell, targets, rng), rng);
}

/** Uses a class feature, if possible (see skillError). */
export function useSkill(game: GameData, state: GameState, c: Character, battle: BattlePhase, skill: string, target: number | undefined, rng: Rng): StepResult {
  const index = target ?? firstAlive(battle.enemies);
  const error = skillError(game, c, battle, skill, index);
  return error ? fail(state, error) : afterMove(game, state, heroSkill(game, openTurn(c, battle), skill, index, rng), rng);
}

/** Drinks a potion as a bonus action: the first one with this id, or the first one. */
export function battlePotion(game: GameData, state: GameState, c: Character, battle: BattlePhase, id: string | undefined, rng: Rng): StepResult {
  const index = c.inventory.findIndex((i) => i.type === "potion" && (id === undefined || i.id === id));
  const potion = c.inventory[index];
  if (!potion) return fail(state, line("battle.noPotions", "warn"));
  if (!battle.budget.bonus) return fail(state, line("error.noBonus", "warn"));
  if (c.hp >= maxHp(game, c.stats, c.level)) return fail(state, line("inventory.hpFull", "warn"));

  const { character: healed, hpRoll } = applyItem(game, c, potion, rng);
  const character = { ...healed, inventory: c.inventory.filter((_, i) => i !== index) };
  const dice = potion.effect.hp ? formatDice(potion.effect.hp) : "";
  const message = msg("battle.potion", { hero: c.name, item: ref("item", potion.id), hp: character.hp - c.hp, dice, diceRoll: hpRoll });
  return afterMove(game, state, say(spend(openTurn(character, battle), { bonus: false }), message), rng);
}

/** Takes the action: a high enough d20 escapes. */
export function flee(game: GameData, state: GameState, c: Character, battle: BattlePhase, rng: Rng): StepResult {
  if (battle.budget.actions <= 0) return fail(state, line("error.noAction", "warn"));
  const names = { hero: c.name, enemy: namesOf(alive(battle.enemies)) };
  const turn = spend(openTurn(c, battle), { actions: battle.budget.actions - 1 });
  const check = { roll: d20(rng), target: game.rules.fleeTarget };
  if (check.roll < check.target) return afterMove(game, state, record(show(turn, msg("battle.fleeFailed", check)), msg("log.fleeFailed", names)), rng);
  const escaped = show(turn, msg("battle.flee.1", check, "warn"), line("battle.flee.2", "warn"));
  return resolve(game, state, { ...record(escaped, msg("log.fled", names)), escaped: true });
}

export const endTurn = (game: GameData, state: GameState, c: Character, battle: BattlePhase, rng: Rng): StepResult =>
  resolve(game, state, passTurn(game, openTurn(c, battle), rng));

/** The hero stops using reactions, or uses them again. Takes nothing from the turn. */
export function toggleReactions(game: GameData, state: GameState, c: Character, battle: BattlePhase): StepResult {
  const reactions = !battle.effects.reactions;
  const turn = withEffects(openTurn(c, battle), { reactions });
  return resolve(game, state, show(turn, line(reactions ? "battle.reactions.on" : "battle.reactions.off", "good")));
}
