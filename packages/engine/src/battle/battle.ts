// The player's moves in battle. Each one checks that it is possible, pays for it and leaves the rest of the turn open.

import { hasCheck, rollCheck } from "../checks";
import { d20, formatDice, rollDice } from "../dice";
import type { AimTarget } from "../effects/types";
import { attacksLeft, isAttack, type Aim } from "../effects/utils";
import { lookup, type GameData } from "../game-data";
import { canUseItem, drink, itemWasted, potionMessage } from "../inventory/utils";
import { fail, line, msg, nameOf, namesOf, ref } from "../messages";
import type { Rng } from "../rng";
import { skillAims, skillError } from "../skills";
import { spellAims, spellError } from "../spells";
import type { StepResult } from "../step/types";
import type { BattlePhase, Character, Effect, Enemy, GameState, Message } from "../types";
import { cantAttack, cantFlee, surprise } from "./conditions";
import { FULL_BUDGET, NO_EFFECTS } from "./constants";
import { extraParts, hurtEnemy } from "./damage";
import { heroSkill, heroSpell } from "./hero";
import { resolve } from "./outcome";
import { afterMove, openRound, passTurn, rollInitiative } from "./rounds";
import { heroAttack } from "./strikes";
import type { BattleIntro } from "./types";
import { alive, firstAlive, isStanding, openTurn, record, say, show, spend, withEffects } from "./utils";

/** Starts a battle after the intro messages: initiative, and the turns of whoever is faster than the hero. */
export function startBattle(game: GameData, state: GameState, c: Character, enemies: Enemy[], rng: Rng, { surprised, intro, spar }: BattleIntro): StepResult {
  const opened = show(openTurn(c, { enemies, order: ["hero"], budget: FULL_BUDGET, effects: NO_EFFECTS, ...(spar && { spar }) }), ...intro);
  const started = record(opened, msg("log.started", { hero: c.name, enemy: namesOf(enemies) }));
  return resolve(game, state, openRound(game, rollInitiative(game, surprise(game, started, surprised), surprised, rng), rng), rng);
}

/** An ambush: the hero may spot it in time (skill check); if not, they are surprised. Without a spot check, it is a plain battle. */
export function ambush(game: GameData, state: GameState, c: Character, enemies: Enemy[], rng: Rng, intro: Message[]): StepResult {
  // A game without a spot check has no surprises.
  if (!hasCheck(game, "spot")) return startBattle(game, state, c, enemies, rng, { intro });
  const { success, ...check } = rollCheck(game, c, "spot", rng, enemies);
  const spotted = success ? msg("check.spot.success", check, "good") : msg("check.spot.fail", check, "bad");
  return startBattle(game, state, c, enemies, rng, { ...(!success && { surprised: "hero" }), intro: [...intro, spotted] });
}

/** One weapon attack on the enemy at `target` (default: the first one standing). */
export function attack(game: GameData, state: GameState, c: Character, battle: BattlePhase, target: number | undefined, rng: Rng): StepResult {
  const index = target ?? firstAlive(battle.enemies);
  if (!isStanding(battle.enemies, index)) return fail(state, line("error.noTarget", "error"));
  if (attacksLeft(battle.budget) <= 0) return fail(state, line("error.noAction", "warn"));
  const charmed = cantAttack(game, battle.effects.heroConditions);
  if (charmed !== undefined) return fail(state, msg("error.cantAttack", { condition: charmed }, "warn"));
  return afterMove(game, state, heroAttack(game, openTurn(c, battle), index, rng), rng);
}

/** Why the hero can't attack with these effects now (charmed), or null. */
function heldBack(game: GameData, battle: BattlePhase, effects: readonly Effect[]): Message | null {
  const condition = isAttack(effects) ? cantAttack(game, battle.effects.heroConditions) : undefined;
  return condition === undefined ? null : msg("error.cantAttack", { condition }, "warn");
}

/** Who a move with these aims is for when nobody is named: the hero, if it can only be for them; or the first enemy standing. */
const defaultTarget = ({ ally, enemy }: ReturnType<typeof spellAims>, battle: BattlePhase): AimTarget => (ally && !enemy ? "hero" : firstAlive(battle.enemies));

/** Casts a known spell, if possible at every target (see spellError). */
export function cast(game: GameData, state: GameState, c: Character, battle: BattlePhase, spell: string, target: AimTarget | number[] | undefined, rng: Rng): StepResult {
  const { effects } = lookup(game, "spells", spell);
  const picked = Array.isArray(target) ? target : [target ?? defaultTarget(spellAims(game, spell), battle)];
  const targets = picked.length > 0 ? picked : [firstAlive(battle.enemies)];
  const error = heldBack(game, battle, effects) ?? targets.map((one) => spellError(game, c, battle, spell, one)).find((e) => e !== null);
  const aim: Aim = targets[0] === "hero" ? "hero" : targets.filter((one) => one !== "hero");
  return error ? fail(state, error) : afterMove(game, state, heroSpell(game, openTurn(c, battle), spell, aim, rng), rng);
}

/** Uses a class feature, if possible (see skillError). */
export function useSkill(game: GameData, state: GameState, c: Character, battle: BattlePhase, skill: string, target: AimTarget | undefined, rng: Rng): StepResult {
  const aimed = target ?? defaultTarget(skillAims(game, skill), battle);
  const error = heldBack(game, battle, lookup(game, "skills", skill).effects) ?? skillError(game, c, battle, skill, aimed);
  return error ? fail(state, error) : afterMove(game, state, heroSkill(game, openTurn(c, battle), skill, aimed, rng), rng);
}

/** Drinks a potion as a bonus action: the first one with this id, or the first one. */
export function battlePotion(game: GameData, state: GameState, c: Character, battle: BattlePhase, id: string | undefined, rng: Rng): StepResult {
  const index = c.inventory.findIndex((i) => i.type === "potion" && (id === undefined || i.id === id));
  const potion = c.inventory[index];
  if (potion?.type !== "potion") return fail(state, line("battle.noPotions", "warn"));
  if (!battle.budget.bonus) return fail(state, line("error.noBonus", "warn"));
  if (!canUseItem(game, c, potion)) return fail(state, itemWasted(game, c, potion));

  const { character, drunk } = drink(game, c, potion, index, rng);
  return afterMove(game, state, say(spend(openTurn(character, battle), { bonus: false }), potionMessage(c.name, potion, drunk)), rng);
}

/** Throws a throwable from the bag at one enemy, taking the action. It always lands; the enemy's defenses count. */
export function throwItem(game: GameData, state: GameState, c: Character, battle: BattlePhase, id: string, target: number | undefined, rng: Rng): StepResult {
  const index = c.inventory.findIndex((i) => i.type === "throwable" && i.id === id);
  const item = c.inventory[index];
  if (item?.type !== "throwable") return fail(state, line("error.noSuchItem", "error"));
  if (battle.budget.actions <= 0) return fail(state, line("error.noAction", "warn"));
  const aimed = target ?? firstAlive(battle.enemies);
  const enemy = battle.enemies[aimed];
  if (!enemy || enemy.hp <= 0) return fail(state, line("error.noTarget", "error"));

  const character = { ...c, inventory: c.inventory.filter((_, i) => i !== index) };
  const damage = rollDice(rng, item.damage);
  const params = { hero: c.name, item: ref("item", id), target: nameOf(enemy), damage, dice: formatDice(item.damage), diceRoll: damage };
  const thrown = say(spend(openTurn(character, battle), { actions: battle.budget.actions - 1 }), msg("battle.throw", params));
  return afterMove(game, state, extraParts(game, hurtEnemy(game, thrown, aimed, damage, rng, item.damageType), aimed, item.extraDamage, rng), rng);
}

/** Takes the action: a high enough d20 escapes. */
export function flee(game: GameData, state: GameState, c: Character, battle: BattlePhase, rng: Rng): StepResult {
  if (battle.budget.actions <= 0) return fail(state, line("error.noAction", "warn"));
  const held = cantFlee(game, battle.effects.heroConditions);
  if (held !== undefined) return fail(state, msg("error.cantFlee", { condition: held }, "warn"));
  const names = { hero: c.name, enemy: namesOf(alive(battle.enemies)) };
  const turn = spend(openTurn(c, battle), { actions: battle.budget.actions - 1 });
  const check = { roll: d20(rng), target: game.rules.fleeTarget };
  if (check.roll < check.target) return afterMove(game, state, record(show(turn, msg("battle.fleeFailed", check)), msg("log.fleeFailed", names)), rng);
  const escaped = show(turn, msg("battle.flee.1", check, "warn"), line("battle.flee.2", "warn"));
  return resolve(game, state, { ...record(escaped, msg("log.fled", names)), escaped: true }, rng);
}

export const endTurn = (game: GameData, state: GameState, c: Character, battle: BattlePhase, rng: Rng): StepResult =>
  resolve(game, state, passTurn(game, openTurn(c, battle), rng), rng);

/** The hero stops using reactions, or uses them again. Takes nothing from the turn. */
export function toggleReactions(game: GameData, state: GameState, c: Character, battle: BattlePhase, rng: Rng): StepResult {
  const reactions = !battle.effects.reactions;
  const turn = withEffects(openTurn(c, battle), { reactions });
  return resolve(game, state, show(turn, line(reactions ? "battle.reactions.on" : "battle.reactions.off", "good")), rng);
}
