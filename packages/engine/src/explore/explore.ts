import { ambush, spawnGroup, startBattle } from "../battle";
import { createEnemy } from "../character";
import { hasCheck, rollCheck } from "../checks";
import { formatDice, rollDice } from "../dice";
import { lookup, type GameData } from "../game-data";
import { fail, line, msg, nameOf, namesOf } from "../messages";
import { advanceQuests } from "../quests/quests";
import type { Rng } from "../rng";
import type { StepResult } from "../step/types";
import type { Character, Enemy, GameState } from "../types";
import { arrival, bossIn, isRoomKey } from "../world";
import { exploreThresholds, rollEvent } from "./utils";

/** Walks through one of the current room's exits; entering the room rolls the explore d20. */
export function move(game: GameData, state: GameState, c: Character, to: string, rng: Rng): StepResult {
  if (!isRoomKey(game, to) || !lookup(game, "rooms", state.room).exits.includes(to)) return fail(state, line("error.noExit", "error"));
  const there = { ...state, room: to, visited: state.visited.includes(to) ? state.visited : [...state.visited, to] };
  const quests = advanceQuests(game, there, c, { kind: "go", room: to }, rng);
  const entered = explore(game, quests.state, quests.state.character ?? c, rng);
  return { state: entered.state, messages: [...arrival(game, state.room, to), ...quests.messages, ...entered.messages] };
}

/** A boss that waits here always fights. A quiet room has nothing else. Otherwise d20 decides: ambush, encounter (fight or sneak past), nothing or treasure. */
export function explore(game: GameData, state: GameState, c: Character, rng: Rng): StepResult {
  const boss = bossIn(game, state.room, c);
  if (boss) {
    const enemy = createEnemy(game, boss);
    // The last boss has its story; the others only rise.
    const story = enemy.final ? [line("boss.intro.1", "story"), line("boss.intro.2", "bad")] : [];
    const intro = [...story, msg("boss.appears", { enemy: nameOf(enemy) }, "bad")];
    return startBattle(game, state, c, [enemy], rng, { intro });
  }

  // A quiet room never rolls: arriving prints only the arrival lines.
  if (game.rooms[state.room]?.quiet === true) return { state, messages: [] };

  const { kind, roll } = rollEvent(game, rng);
  const rolled = msg("explore.roll", { roll, ...exploreThresholds(game) });

  // A room where no group may come (their enemies' scenarios) stays quiet.
  const enemies = kind === "battle" || kind === "surprise" ? spawnGroup(game, state.room, c.level, rng) : [];
  if (enemies.length > 0) {
    const names = namesOf(enemies);
    const group = Array.isArray(names);
    if (kind === "surprise") {
      const appears = group ? msg("explore.surprise.group", { enemies: names }, "bad") : msg("explore.surprise.appears", { enemy: names }, "bad");
      return ambush(game, state, c, enemies, rng, [rolled, line("explore.surprise.1", "bad"), appears]);
    }
    const appears = group ? msg("explore.battle.group", { enemies: names }, "bad") : msg("explore.battle.appears", { enemy: names }, "bad");
    return {
      state: { ...state, phase: { kind: "encounter", enemies } },
      messages: [rolled, line("explore.battle.1", "bad"), line("explore.battle.2", "bad"), appears],
    };
  }

  if (kind === "treasure") {
    const { treasureDice } = game.rules;
    const gold = rollDice(rng, treasureDice);
    const character = { ...c, gold: c.gold + gold };
    return {
      state: { ...state, character },
      messages: [
        rolled,
        line("explore.treasure.1", "warn"),
        line("explore.treasure.2", "warn"),
        msg("explore.treasure.found", { gold, total: character.gold, dice: formatDice(treasureDice), diceRoll: gold }, "warn"),
      ],
    };
  }

  return {
    state,
    messages: [rolled, line("explore.nothing.1", "story"), line("explore.nothing.2", "story"), line("explore.nothing.3", "story")],
  };
}

/** Attacks the enemies that haven't seen the hero yet: they are surprised. */
export const fight = (game: GameData, state: GameState, c: Character, enemies: Enemy[], rng: Rng): StepResult =>
  startBattle(game, state, c, enemies, rng, { surprised: "enemies", intro: [] });

/** Skill check to walk past them. Success: no battle and no rewards. Failure: the hero is surprised. */
export function sneak(game: GameData, state: GameState, c: Character, enemies: Enemy[], rng: Rng): StepResult {
  if (!hasCheck(game, "sneak")) return fail(state, line("error.noSneak", "error"));
  const { success, ...check } = rollCheck(game, c, "sneak", rng, enemies);
  if (success) return { state: { ...state, phase: { kind: "explore" } }, messages: [msg("check.sneak.success", check, "good")] };
  return startBattle(game, state, c, enemies, rng, { surprised: "hero", intro: [msg("check.sneak.fail", check, "bad")] });
}
