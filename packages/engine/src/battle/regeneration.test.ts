import { describe, expect, it } from "vitest";
import { createEngine } from "../engine";
import type { GameData } from "../game-data";
import { d, heroOf, inBattle, keysOf, seq, TERMINAL_VOID } from "../test/helpers";
import type { Character, RaceStats } from "../types";
import { maxHp, maxMp } from "../stats";

const END = { type: "endTurn" } as const;
const withRace = (race: Partial<RaceStats>): GameData => ({ ...TERMINAL_VOID, races: { troll: { id: "troll", ...race }, cave: { id: "cave", of: "troll" } }, defaultRace: "troll" });

/** The hero ends the turn, the ogre misses, and theirs starts again. */
function nextTurn(race: Partial<RaceStats>, over: Partial<Character>, cls: "mage" | "warrior" = "mage") {
  return createEngine(withRace(race)).step(inBattle("ogre", heroOf(cls, 9, { race: "troll", inventory: [], ...over })), END, seq(d(1)));
}
const mage = heroOf("mage", 9);
const mostHp = maxHp(TERMINAL_VOID, mage.stats, 9);
const mostMp = maxMp(TERMINAL_VOID, mage.stats, 9);

describe("a race that regenerates", () => {
  it("gives a share of the max HP and MP at the start of each turn, and says so", () => {
    const r = nextTurn({ regeneratesHp: 0.1, regeneratesMp: 0.1 }, { hp: 5, mp: 0 });
    const [hp, mp] = [Math.floor(mostHp / 10), Math.floor(mostMp / 10)];
    expect(r.state.character).toMatchObject({ hp: 5 + hp, mp });
    expect(r.messages.slice(-3)).toMatchObject([
      { key: "battle.regenerates", params: { enemy: "Ada", hp }, tone: "good" },
      { key: "battle.regeneratesMp", params: { enemy: "Ada", mp }, tone: "good" },
      { key: "battle.turn" },
    ]);
  });

  it("gives 1 at least, never over the max, and nothing without it", () => {
    expect(nextTurn({ regeneratesHp: 0.001, regeneratesMp: 0.001 }, { hp: 5, mp: 0 }).state.character).toMatchObject({ hp: 6, mp: 1 });
    expect(nextTurn({ regeneratesHp: 1, regeneratesMp: 1 }, { hp: mostHp - 1, mp: mostMp - 1 }).state.character).toMatchObject({ hp: mostHp, mp: mostMp });
    expect(keysOf(nextTurn({ regeneratesHp: 1, regeneratesMp: 1 }, { hp: mostHp, mp: mostMp }))).toEqual(["battle.miss", "battle.turn"]);
    expect(keysOf(nextTurn({}, { hp: 5, mp: 0 }))).toEqual(["battle.miss", "battle.turn"]);
  });

  it("isn't changed by how much healing or MP reaches it, and passes to its subraces", () => {
    expect(nextTurn({ regeneratesHp: 1, regeneratesMp: 1, healing: 0.05, mpRegen: 0 }, { hp: 5, mp: 0, race: "cave" }).state.character).toMatchObject({ hp: mostHp, mp: mostMp });
  });

  it("gives no MP to a class without spells", () => {
    expect(keysOf(nextTurn({ regeneratesMp: 1 }, {}, "warrior"))).not.toContain("battle.regeneratesMp");
  });
});
