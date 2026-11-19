import { describe, expect, it } from "vitest";
import { rollEvent } from ".";
import { createGame } from "../game";
import { step } from "../step";
import { d, never, seq, withHero } from "../test/helpers";

const ORC = { ref: "enemy", id: "orc" };
const SLIME = { ref: "enemy", id: "slime" };

describe("explore", () => {
  it.each([
    [1, "surprise"],
    [2, "battle"],
    [13, "battle"],
    [14, "nothing"],
    [18, "nothing"],
    [19, "treasure"],
    [20, "treasure"],
  ])("d20 = %i → %s", (roll, kind) => {
    expect(rollEvent(seq(d(roll)))).toEqual({ kind, roll });
  });

  it("battle: spawns an enemy at the hero's level and rolls initiative", () => {
    // event 5 → battle, pick 0.99 → orc, initiative hero 15 vs orc 9
    const { state, messages } = step(withHero({ level: 2 }), { type: "explore" }, seq(d(5), 0.99, d(15), d(9)));
    expect(state.phase).toMatchObject({ kind: "battle", enemy: { id: "orc", level: 2 }, heroFirst: true });
    expect(messages[0]).toEqual({
      key: "explore.roll",
      params: { roll: 5, surpriseMax: 1, battleMax: 13, nothingMax: 18 },
      tone: "info",
    });
    expect(messages.slice(-2)).toEqual([
      { key: "battle.initiative", params: { hero: "Sito", heroRoll: 15, enemy: ORC, enemyRoll: 9 }, tone: "info" },
      { key: "battle.first", params: { name: "Sito" }, tone: "info" },
    ]);
    expect(state.log.map((m) => m.key)).toEqual(["log.started", "battle.initiative"]);
  });

  it("initiative: enemy rolling higher acts first; ties go to the hero", () => {
    const lose = step(withHero(), { type: "explore" }, seq(d(5), 0, d(3), d(4))).state;
    expect(lose.phase).toMatchObject({ heroFirst: false });
    const tie = step(withHero(), { type: "explore" }, seq(d(5), 0, d(7), d(7))).state;
    expect(tie.phase).toMatchObject({ heroFirst: true });
  });

  it("surprise: the enemy strikes before initiative", () => {
    // event 1, slime, slime attack 11 + hero dodge 1 → hit, then initiative 12 vs 4
    const { state, messages } = step(withHero(), { type: "explore" }, seq(d(1), 0, d(11), d(1), d(12), d(4)));
    expect(messages.map((m) => m.key)).toEqual([
      "explore.roll",
      "explore.surprise.1",
      "explore.surprise.appears",
      "battle.hit",
      "battle.initiative",
      "battle.first",
    ]);
    expect(messages[3]?.params).toMatchObject({ attacker: SLIME, target: "Sito" });
    expect(state.character?.hp).toBe(75);
    expect(state.phase).toMatchObject({ kind: "battle", heroFirst: true });
  });

  it("surprise can knock the hero out before the fight starts", () => {
    const { state, messages } = step(withHero({ hp: 1 }), { type: "explore" }, seq(d(1), 0, d(11), d(1)));
    expect(state.phase.kind).toBe("explore");
    expect(state.character?.hp).toBe(80);
    expect(messages.at(-1)?.key).toBe("battle.defeat.2");
  });

  it("treasure: 3d6+2 gold", () => {
    // event 19, dice 1+1+1 +2 = 5
    const { state, messages } = step(withHero({ gold: 10 }), { type: "explore" }, seq(d(19), 0, 0, 0));
    expect(state.character?.gold).toBe(15);
    expect(messages.at(-1)).toMatchObject({ key: "explore.treasure.found", params: { gold: 5, total: 15 } });
  });

  it("treasure: max is 20 gold", () => {
    const { state } = step(withHero(), { type: "explore" }, seq(d(20), 0.99, 0.99, 0.99));
    expect(state.character?.gold).toBe(20);
  });

  it("nothing: state untouched", () => {
    const s0 = withHero();
    const r = step(s0, { type: "explore" }, seq(d(14)));
    expect(r.state).toBe(s0);
    expect(r.messages.map((m) => m.key)).toEqual(["explore.roll", "explore.nothing.1", "explore.nothing.2", "explore.nothing.3"]);
  });

  it("needs a character", () => {
    expect(step(createGame(), { type: "explore" }, never).messages[0]?.tone).toBe("error");
  });
});
