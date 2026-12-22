import { createEnemy } from "../character";
import { AREAS, BOSS_MIN_LEVEL, type EnemyKey, type RoomKey } from "../data";
import { pick, type Rng } from "../rng";
import type { Enemy } from "../types";
import { areaOf, enemyLevel, enemySets } from "../world";

/**
 * Enemies that fight together. Those of the same type are numbered (Goblin 1, Goblin 2) so the player
 * can tell them apart. `share`: part of its normal HP each one has.
 */
export function createGroup(keys: readonly EnemyKey[], level: number, share = 1): Enemy[] {
  return keys.map((key, i) => {
    const enemy = createEnemy(key, level, share);
    const repeated = keys.filter((k) => k === key).length > 1;
    return repeated ? { ...enemy, number: keys.slice(0, i + 1).filter((k) => k === key).length } : enemy;
  });
}

/** The boss alone, at the hero's level but never below its minimum. */
export const createBoss = (key: EnemyKey, level: number): Enemy => createEnemy(key, Math.max(level, BOSS_MIN_LEVEL));

/** Rolls how many come and then who, both from the room's area. */
export function spawnGroup(room: RoomKey, level: number, rng: Rng): Enemy[] {
  const size = pick(rng, AREAS[areaOf(room)].groupSizes);
  return createGroup(pick(rng, enemySets(room, size, level)), enemyLevel(room, size, level));
}
