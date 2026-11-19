import { createEnemy } from "../character";
import { ENEMY_KEYS, TREASURE_GOLD } from "../data";
import { appendLog } from "../log";
import { line, msg, ref } from "../messages";
import { pick, randInt, type Rng } from "../rng";
import type { StepResult } from "../step/types";
import type { Character, GameState } from "../types";
import { rollEvent } from "./utils";

/** Random exploration event: battle, treasure or nothing. */
export function explore(state: GameState, c: Character, rng: Rng): StepResult {
  const kind = rollEvent(rng);

  if (kind === "battle") {
    const enemy = createEnemy(pick(rng, ENEMY_KEYS), c.level);
    const enemyName = ref("enemy", enemy.id);
    return {
      state: {
        ...state,
        phase: { kind: "battle", enemy },
        log: appendLog(state.log, msg("log.started", { hero: c.name, enemy: enemyName, level: enemy.level })),
      },
      messages: [
        line("explore.battle.1", "bad"),
        line("explore.battle.2", "bad"),
        msg("explore.battle.appears", { enemy: enemyName }, "bad"),
      ],
    };
  }

  if (kind === "treasure") {
    const gold = randInt(rng, TREASURE_GOLD[0], TREASURE_GOLD[1]);
    const character = { ...c, gold: c.gold + gold };
    return {
      state: { ...state, character },
      messages: [
        line("explore.treasure.1", "warn"),
        line("explore.treasure.2", "warn"),
        msg("explore.treasure.found", { gold, total: character.gold }, "warn"),
      ],
    };
  }

  return {
    state,
    messages: [line("explore.nothing.1", "story"), line("explore.nothing.2", "story"), line("explore.nothing.3", "story")],
  };
}
