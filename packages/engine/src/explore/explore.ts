import { ambush, createBoss, spawnGroup, startBattle } from "../battle";
import { rollCheck } from "../checks";
import { ROOMS, TREASURE_DICE, type RoomKey } from "../data";
import { formatDice, rollDice } from "../dice";
import { fail, line, msg, nameOf, namesOf } from "../messages";
import type { Rng } from "../rng";
import type { StepResult } from "../step/types";
import type { Character, Enemy, GameState } from "../types";
import { arrival, bossIn, isRoomKey } from "../world";
import { exploreThresholds, rollEvent } from "./utils";

/** Walks through one of the current room's exits; entering the room rolls the explore d20. */
export function move(state: GameState, c: Character, to: RoomKey, rng: Rng): StepResult {
  if (!isRoomKey(to) || !ROOMS[state.room].exits.includes(to)) return fail(state, line("error.noExit", "error"));
  const entered = explore({ ...state, room: to }, c, rng);
  return { state: entered.state, messages: [...arrival(state.room, to), ...entered.messages] };
}

/** A boss that waits here always fights. Otherwise d20 decides: ambush, encounter (fight or sneak past), nothing or treasure. */
export function explore(state: GameState, c: Character, rng: Rng): StepResult {
  const boss = bossIn(state.room, c);
  if (boss) {
    const enemy = createBoss(boss, c.level);
    const intro = [line("boss.intro.1", "story"), line("boss.intro.2", "bad"), msg("boss.appears", { enemy: nameOf(enemy), level: enemy.level }, "bad")];
    return startBattle(state, c, [enemy], rng, { surprise: false, intro });
  }

  const { kind, roll } = rollEvent(rng);
  const rolled = msg("explore.roll", { roll, ...exploreThresholds() });

  if (kind === "battle" || kind === "surprise") {
    const enemies = spawnGroup(state.room, c.level, rng);
    const names = namesOf(enemies);
    const group = Array.isArray(names);
    if (kind === "surprise") {
      const appears = group ? msg("explore.surprise.group", { enemies: names }, "bad") : msg("explore.surprise.appears", { enemy: names }, "bad");
      return ambush(state, c, enemies, rng, [rolled, line("explore.surprise.1", "bad"), appears]);
    }
    const appears = group ? msg("explore.battle.group", { enemies: names }, "bad") : msg("explore.battle.appears", { enemy: names }, "bad");
    return {
      state: { ...state, phase: { kind: "encounter", enemies } },
      messages: [rolled, line("explore.battle.1", "bad"), line("explore.battle.2", "bad"), appears],
    };
  }

  if (kind === "treasure") {
    const gold = rollDice(rng, TREASURE_DICE);
    const character = { ...c, gold: c.gold + gold };
    return {
      state: { ...state, character },
      messages: [
        rolled,
        line("explore.treasure.1", "warn"),
        line("explore.treasure.2", "warn"),
        msg("explore.treasure.found", { gold, total: character.gold, dice: formatDice(TREASURE_DICE), diceRoll: gold }, "warn"),
      ],
    };
  }

  return {
    state,
    messages: [rolled, line("explore.nothing.1", "story"), line("explore.nothing.2", "story"), line("explore.nothing.3", "story")],
  };
}

/** Attacks the enemies that haven't seen the hero yet: initiative as usual. */
export const fight = (state: GameState, c: Character, enemies: Enemy[], rng: Rng): StepResult =>
  startBattle(state, c, enemies, rng, { surprise: false, intro: [] });

/** Skill check to walk past them. Success: no battle and no rewards. Failure: they strike first. */
export function sneak(state: GameState, c: Character, enemies: Enemy[], rng: Rng): StepResult {
  const { success, ...check } = rollCheck(c, "sneak", rng);
  if (success) return { state: { ...state, phase: { kind: "explore" } }, messages: [msg("check.sneak.success", check, "good")] };
  return startBattle(state, c, enemies, rng, { surprise: true, intro: [msg("check.sneak.fail", check, "bad")] });
}
