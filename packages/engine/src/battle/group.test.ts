import { describe, expect, it } from "vitest";
import { createGroup, groupsIn, spawnGroup } from "../test/helpers";
import { createRng } from "../rng";

const has = (level: number, id: string) => groupsIn("syscall_gate", level).some((g) => g.enemies.join() === id);

describe("groups", () => {
  it("numbers the repeated ones, with all their HP", () => {
    expect(createGroup(["wolf", "orc", "wolf"]).map((e) => [e.id, e.number, e.hp])).toEqual([["wolf", 1, 11], ["orc", undefined, 15], ["wolf", 2, 11]]);
  });

  it("weights: heavier groups come more often, and only the ones of the hero's level", () => {
    const rng = createRng(1);
    const seen: Record<string, number> = {};
    for (let i = 0; i < 9000; i++) {
      const key = spawnGroup("prompt_plaza", 1, rng).map((e) => e.id).join("+");
      seen[key] = (seen[key] ?? 0) + 1;
    }
    // weights 3, 2, 2
    expect(Object.keys(seen).toSorted()).toEqual(["goblin", "kobold", "slime"]);
    expect(seen.slime! / 9000).toBeCloseTo(3 / 7, 1);
    expect(seen.goblin! / 9000).toBeCloseTo(2 / 7, 1);
    expect(seen.kobold! / 9000).toBeCloseTo(2 / 7, 1);
  });

  it("level limits", () => {
    expect([6, 7].map((level) => has(level, "troll"))).toEqual([false, true]);
    expect([7, 8].map((level) => has(level, "ogre"))).toEqual([true, false]);
  });
});
