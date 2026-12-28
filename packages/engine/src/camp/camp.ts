import { ambush, spawnGroup } from "../battle";
import { heal, restoreMp } from "../character";
import { d20, dice, formatDice, rollDice } from "../dice";
import type { GameData } from "../game-data";
import { line, msg, namesOf } from "../messages";
import type { Rng } from "../rng";
import { isCaster } from "../spells";
import { halfLevel, hpBonus, maxHp, maxMp } from "../stats";
import type { StepResult } from "../step/types";
import type { Character, GameState } from "../types";
import { ambushMax } from "./utils";

/** Whether the hero may make camp in this room: yes, unless the room says `canCamp: false`. */
export function canCampIn(game: GameData, room: string): boolean {
  return game.rooms[room]?.canCamp !== false;
}

/**
 * Sets up camp: from now on the hero can rest as many turns as they dare. The room becomes the
 * hero's respawn point (where they wake up after a defeat).
 */
export function makeCamp(game: GameData, state: GameState): StepResult {
  if (!canCampIn(game, state.room)) return { state, messages: [line("error.noCampHere", "error")] };
  return {
    state: { ...state, phase: { kind: "camp", turns: 0 }, respawn: state.room },
    messages: [line("camp.made", "story")],
  };
}

export function breakCamp(state: GameState, turns: number): StepResult {
  return { state: { ...state, phase: { kind: "explore" } }, messages: [msg("camp.broken", { turns }, "story")] };
}

/**
 * One rest turn in camp. d20 watch roll: ≤ ambushMax(turns) ambush (battle, camp lost, no healing) ·
 * 20 full HP · otherwise heal half of the hit dice. Casters also recover MP: full on 20, else some dice. Every turn makes the next ambush more likely.
 */
export function rest(game: GameData, state: GameState, c: Character, turns: number, rng: Rng): StepResult {
  const { restManaSides, restPerfectRoll } = game.rules;
  const max = maxHp(game, c.stats, c.level);
  const maxMana = maxMp(game, c.stats, c.level);
  const needsMana = isCaster(game, c) && c.mp < maxMana;
  if (c.hp >= max && !needsMana) return { state, messages: [line("rest.notNeeded", "warn")] };

  const roll = d20(rng);
  const risk = ambushMax(game, turns);
  const intro = [msg("rest.start", { turn: turns + 1 }, "story"), msg("rest.watch", { roll, ambushMax: risk, perfect: restPerfectRoll })];

  // Nobody may come to a room whose scenario no group's enemies come to: the rest goes on.
  const enemies = roll <= risk ? spawnGroup(game, state.room, c.level, rng) : [];
  if (enemies.length > 0) {
    const names = namesOf(enemies);
    const appears = Array.isArray(names)
      ? msg("rest.ambush.group", { enemies: names }, "bad")
      : msg("rest.ambush.appears", { enemy: names }, "bad");
    return ambush(game, state, c, enemies, rng, [...intro, line("rest.ambush.1", "bad"), appears]);
  }

  const phase = { kind: "camp" as const, turns: turns + 1 };

  if (roll === restPerfectRoll) {
    const character = { ...c, hp: max, ...(needsMana && { mp: maxMana }) };
    const mana = needsMana ? [msg("rest.manaFull", { mp: maxMana - c.mp }, "good")] : [];
    return { state: { ...state, character, phase }, messages: [...intro, msg("rest.perfect", { hp: max - c.hp }, "good"), ...mana] };
  }

  let character = c;
  const messages = [...intro];
  if (c.hp < max) {
    const healDice = dice(halfLevel(c.level), c.stats.hitDie, halfLevel(c.level) * hpBonus(game, c.stats, c.level));
    const diceRoll = rollDice(rng, healDice);
    character = heal(game, character, diceRoll);
    messages.push(msg("rest.heal", { hp: character.hp - c.hp, dice: formatDice(healDice), diceRoll }, "good"));
  }
  if (needsMana) {
    const manaDice = dice(halfLevel(c.level), restManaSides);
    const diceRoll = rollDice(rng, manaDice);
    character = restoreMp(game, character, diceRoll);
    messages.push(msg("rest.mana", { mp: character.mp - c.mp, dice: formatDice(manaDice), diceRoll }, "good"));
  }
  return { state: { ...state, character, phase }, messages };
}
