import { startBattle } from "../battle";
import { createEnemy } from "../character";
import { ENEMY_KEYS, TREASURE_DICE } from "../data";
import { formatDice, rollDice } from "../dice";
import { line, msg, ref } from "../messages";
import { pick, type Rng } from "../rng";
import type { StepResult } from "../step/types";
import type { Character, GameState } from "../types";
import { exploreThresholds, rollEvent } from "./utils";

/** d20 decides: surprise attack, battle, nothing or treasure. */
export function explore(state: GameState, c: Character, rng: Rng): StepResult {
  const { kind, roll } = rollEvent(rng);
  const rolled = msg("explore.roll", { roll, ...exploreThresholds() });

  if (kind === "battle" || kind === "surprise") {
    const enemy = createEnemy(pick(rng, ENEMY_KEYS), c.level);
    const name = ref("enemy", enemy.id);
    const intro =
      kind === "surprise"
        ? [rolled, line("explore.surprise.1", "bad"), msg("explore.surprise.appears", { enemy: name }, "bad")]
        : [rolled, line("explore.battle.1", "bad"), line("explore.battle.2", "bad"), msg("explore.battle.appears", { enemy: name }, "bad")];
    return startBattle(state, c, enemy, rng, { surprise: kind === "surprise", intro });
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
