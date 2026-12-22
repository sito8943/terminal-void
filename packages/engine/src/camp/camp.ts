import { spawnGroup, startBattle } from "../battle";
import { heal, restoreMp } from "../character";
import { REST_HEAL_EXTRA_DICE, REST_HEAL_SIDES, REST_MANA_EXTRA_DICE, REST_MANA_SIDES, REST_PERFECT_ROLL } from "../data";
import { d20, dice, formatDice, rollDice } from "../dice";
import { line, msg, namesOf } from "../messages";
import type { Rng } from "../rng";
import { isCaster } from "../spells";
import { maxHp, maxMp } from "../stats";
import type { StepResult } from "../step/types";
import type { Character, GameState } from "../types";
import { ambushMax } from "./utils";

/**
 * Sets up camp: from now on the hero can rest as many turns as they dare. The room becomes the
 * hero's respawn point (where they wake up after a defeat).
 */
export function makeCamp(state: GameState): StepResult {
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
 * 20 full HP · otherwise heal (level+3)d8. Casters also recover MP: full on 20, else (level+3)d6. Every turn makes the next ambush more likely.
 */
export function rest(state: GameState, c: Character, turns: number, rng: Rng): StepResult {
  const max = maxHp(c.stats, c.level);
  const maxMana = maxMp(c.stats, c.level);
  const needsMana = isCaster(c) && c.mp < maxMana;
  if (c.hp >= max && !needsMana) return { state, messages: [line("rest.notNeeded", "warn")] };

  const roll = d20(rng);
  const risk = ambushMax(turns);
  const intro = [msg("rest.start", { turn: turns + 1 }, "story"), msg("rest.watch", { roll, ambushMax: risk, perfect: REST_PERFECT_ROLL })];

  if (roll <= risk) {
    const enemies = spawnGroup(state.room, c.level, rng);
    const names = namesOf(enemies);
    const appears = Array.isArray(names)
      ? msg("rest.ambush.group", { enemies: names }, "bad")
      : msg("rest.ambush.appears", { enemy: names }, "bad");
    return startBattle(state, c, enemies, rng, {
      surprise: true,
      intro: [...intro, line("rest.ambush.1", "bad"), appears],
    });
  }

  const phase = { kind: "camp" as const, turns: turns + 1 };

  if (roll === REST_PERFECT_ROLL) {
    const character = { ...c, hp: max, ...(needsMana && { mp: maxMana }) };
    const mana = needsMana ? [msg("rest.manaFull", { mp: maxMana - c.mp }, "good")] : [];
    return { state: { ...state, character, phase }, messages: [...intro, msg("rest.perfect", { hp: max - c.hp }, "good"), ...mana] };
  }

  let character = c;
  const messages = [...intro];
  if (c.hp < max) {
    const healDice = dice(c.level + REST_HEAL_EXTRA_DICE, REST_HEAL_SIDES);
    const diceRoll = rollDice(rng, healDice);
    character = heal(character, diceRoll);
    messages.push(msg("rest.heal", { hp: character.hp - c.hp, dice: formatDice(healDice), diceRoll }, "good"));
  }
  if (needsMana) {
    const manaDice = dice(c.level + REST_MANA_EXTRA_DICE, REST_MANA_SIDES);
    const diceRoll = rollDice(rng, manaDice);
    character = restoreMp(character, diceRoll);
    messages.push(msg("rest.mana", { mp: character.mp - c.mp, dice: formatDice(manaDice), diceRoll }, "good"));
  }
  return { state: { ...state, character, phase }, messages };
}
