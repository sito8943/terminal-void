import { describe, expect, it } from "vitest";
import { AREA_KEYS, AREAS, ENEMY_KEYS, ROOM_KEYS, ROOMS, SCENARIO_KEYS, SCENARIOS, START_ROOM } from ".";

describe("world map", () => {
  it("exits lead to real rooms, never to the same room, and always both ways", () => {
    for (const key of ROOM_KEYS) {
      const { exits } = ROOMS[key];
      expect(exits.length, key).toBeGreaterThan(0);
      expect(new Set(exits).size, key).toBe(exits.length);
      for (const to of exits) {
        expect(to, key).not.toBe(key);
        expect(ROOMS[to].exits, `${to} → ${key}`).toContain(key);
      }
    }
  });

  it("every room can be reached from the start room", () => {
    const seen = new Set([START_ROOM]);
    const queue = [START_ROOM];
    for (let room = queue.shift(); room; room = queue.shift()) {
      for (const to of ROOMS[room].exits) if (!seen.has(to)) (seen.add(to), queue.push(to));
    }
    expect([...seen].sort()).toEqual([...ROOM_KEYS].sort());
  });

  it("every area has its own enemies and every enemy lives somewhere", () => {
    for (const area of AREA_KEYS) {
      const { enemies } = AREAS[area];
      expect(enemies.length, area).toBeGreaterThan(0);
      expect(new Set(enemies).size, area).toBe(enemies.length);
      const { groups, groupSizes } = AREAS[area];
      // Whatever the size rolled, there is a group for a level 1 hero, and no group is unreachable.
      for (const size of groupSizes.filter((n) => n > 1)) {
        expect(groups.some((g) => g.enemies.length === size && !g.minLevel), `${area} ${size}`).toBe(true);
      }
      for (const g of groups) expect(groupSizes, `${area} ${g.enemies}`).toContain(g.enemies.length);
    }
    const bosses = ROOM_KEYS.flatMap((r) => ROOMS[r].boss ?? []);
    expect(bosses).toEqual(["lich"]);
    expect(new Set([...AREA_KEYS.flatMap((a) => [...AREAS[a].enemies, ...AREAS[a].groups.flatMap((g) => g.enemies)]), ...bosses])).toEqual(new Set(ENEMY_KEYS));
  });

  it("every area has scenarios and every scenario has rooms", () => {
    for (const area of AREA_KEYS) expect(SCENARIO_KEYS.some((s) => SCENARIOS[s].area === area), area).toBe(true);
    for (const scenario of SCENARIO_KEYS) expect(ROOM_KEYS.some((r) => ROOMS[r].scenario === scenario), scenario).toBe(true);
  });
});
