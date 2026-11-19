import { EVENT_CHANCES, type EventKind } from "../data";
import { randInt, type Rng } from "../rng";

/** Roll 1–100 against EVENT_CHANCES (bigger chance → more often). */
export function rollEvent(rng: Rng): EventKind {
  let roll = randInt(rng, 1, 100);
  for (const [kind, chance] of EVENT_CHANCES) {
    if (roll <= chance) return kind;
    roll -= chance;
  }
  return "nothing";
}
