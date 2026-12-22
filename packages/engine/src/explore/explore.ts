import { spawnGroup, startBattle } from "../battle";
import { ROOMS, TREASURE_DICE, type RoomKey } from "../data";
import { formatDice, rollDice } from "../dice";
import { fail, line, msg, namesOf } from "../messages";
import type { Rng } from "../rng";
import type { StepResult } from "../step/types";
import type { Character, GameState } from "../types";
import { arrival, isRoomKey } from "../world";
import { exploreThresholds, rollEvent } from "./utils";

/** Walks through one of the current room's exits; entering the room rolls the explore d20. */
export function move(state: GameState, c: Character, to: RoomKey, rng: Rng): StepResult {
  if (!isRoomKey(to) || !ROOMS[state.room].exits.includes(to)) return fail(state, line("error.noExit", "error"));
  const entered = explore({ ...state, room: to }, c, rng);
  return { state: entered.state, messages: [...arrival(state.room, to), ...entered.messages] };
}

/** d20 decides: surprise attack, battle, nothing or treasure. */
export function explore(state: GameState, c: Character, rng: Rng): StepResult {
  const { kind, roll } = rollEvent(rng);
  const rolled = msg("explore.roll", { roll, ...exploreThresholds() });

  if (kind === "battle" || kind === "surprise") {
    const enemies = spawnGroup(state.room, c.level, rng);
    const names = namesOf(enemies);
    const intro =
      kind === "surprise"
        ? [
            rolled,
            line("explore.surprise.1", "bad"),
            Array.isArray(names)
              ? msg("explore.surprise.group", { enemies: names }, "bad")
              : msg("explore.surprise.appears", { enemy: names }, "bad"),
          ]
        : [
            rolled,
            line("explore.battle.1", "bad"),
            line("explore.battle.2", "bad"),
            Array.isArray(names)
              ? msg("explore.battle.group", { enemies: names }, "bad")
              : msg("explore.battle.appears", { enemy: names }, "bad"),
          ];
    return startBattle(state, c, enemies, rng, { surprise: kind === "surprise", intro });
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
