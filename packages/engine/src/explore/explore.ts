import { createEnemy } from "../character";
import { ENEMY_KEYS, EVENT_STORIES, TREASURE_GOLD } from "../data";
import { appendLog } from "../log";
import { story } from "../messages";
import { pick, randInt, type Rng } from "../rng";
import type { StepResult } from "../step/types";
import type { Character, GameState } from "../types";
import { rollEvent } from "./utils";

/** Random exploration event: battle, treasure or nothing. */
export function explore(state: GameState, c: Character, rng: Rng): StepResult {
  const kind = rollEvent(rng);

  if (kind === "battle") {
    const enemy = createEnemy(pick(rng, ENEMY_KEYS), c.level);
    return {
      state: {
        ...state,
        phase: { kind: "battle", enemy },
        log: appendLog(state.log, `Battle started: ${c.name} vs ${enemy.name} (level ${enemy.level})`),
      },
      messages: story([...EVENT_STORIES.battle, `A wild ${enemy.name} appears! Prepare for battle!`], "bad"),
    };
  }

  if (kind === "treasure") {
    const gold = randInt(rng, TREASURE_GOLD[0], TREASURE_GOLD[1]);
    const character = { ...c, gold: c.gold + gold };
    return {
      state: { ...state, character },
      messages: story([...EVENT_STORIES.treasure, `You found ${gold} gold! Total: ${character.gold}`], "warn"),
    };
  }

  return { state, messages: story(EVENT_STORIES.nothing) };
}
