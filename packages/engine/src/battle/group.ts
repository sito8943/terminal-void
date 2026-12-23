import { createEnemy } from "../character";
import type { EnemyKey, RoomKey } from "../data";
import { randInt, type Rng } from "../rng";
import type { Enemy } from "../types";
import { groupsIn } from "../world";

/** Enemies that fight together. Those of the same type are numbered (Goblin 1, Goblin 2) so the player can tell them apart. */
export function createGroup(keys: readonly EnemyKey[]): Enemy[] {
  return keys.map((key, i) => {
    const enemy = createEnemy(key);
    const repeated = keys.filter((k) => k === key).length > 1;
    return repeated ? { ...enemy, number: keys.slice(0, i + 1).filter((k) => k === key).length } : enemy;
  });
}

/** One roll over the weights of the groups that can show up in the room. */
export function spawnGroup(room: RoomKey, level: number, rng: Rng): Enemy[] {
  const groups = groupsIn(room, level);
  let left = randInt(rng, 1, groups.reduce((sum, g) => sum + (g.weight ?? 1), 0));
  const picked = groups.find((g) => (left -= g.weight ?? 1) <= 0);
  return createGroup(picked?.enemies ?? []);
}
