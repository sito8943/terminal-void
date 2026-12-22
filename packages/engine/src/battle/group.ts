import { createEnemy } from "../character";
import { AREAS, GROUP_HP, type EnemyKey, type RoomKey } from "../data";
import { pick, type Rng } from "../rng";
import type { Enemy } from "../types";
import { areaOf, enemyPool } from "../world";

/**
 * Enemies that fight together. In groups each one has less HP (GROUP_HP), and enemies of the same
 * type are numbered (Goblin 1, Goblin 2) so the player can tell them apart.
 */
export function createGroup(keys: readonly EnemyKey[], level: number): Enemy[] {
  const share = GROUP_HP[keys.length] ?? 1;
  return keys.map((key, i) => {
    const enemy = createEnemy(key, level, share);
    const repeated = keys.filter((k) => k === key).length > 1;
    return repeated ? { ...enemy, number: keys.slice(0, i + 1).filter((k) => k === key).length } : enemy;
  });
}

/** Rolls the group size and then each enemy, both from the room's area. */
export function spawnGroup(room: RoomKey, level: number, rng: Rng): Enemy[] {
  const size = pick(rng, AREAS[areaOf(room)].groupSizes);
  const pool = enemyPool(room);
  return createGroup(Array.from({ length: size }, () => pick(rng, pool)), level);
}
