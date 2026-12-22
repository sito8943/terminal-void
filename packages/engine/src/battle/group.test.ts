import { describe, expect, it } from "vitest";
import { createGroup } from ".";
import { createEnemy } from "../character";
import { maxHp } from "../stats";
import { step } from "../step";
import { d, hits, inBattle, never, seq } from "../test/helpers";

const SLIME_1 = { ref: "enemy", id: "slime", number: 1 };
const SLIME_2 = { ref: "enemy", id: "slime", number: 2 };

describe("createGroup", () => {
  it("a single enemy is a plain one", () => {
    expect(createGroup(["orc"], 3)).toEqual([createEnemy("orc", 3)]);
  });

  it("numbers only repeated types and shares HP", () => {
    const group = createGroup(["goblin", "wolf", "goblin"], 1);
    expect(group.map((e) => [e.id, e.number])).toEqual([["goblin", 1], ["wolf", undefined], ["goblin", 2]]);
    for (const e of group) {
      expect(e.hp).toBeLessThan(createEnemy("goblin").hp);
      expect(e.hp).toBe(maxHp(e.stats, e.level));
    }
  });
});

describe("group battle", () => {
  const pair = () => inBattle(["slime", "slime"]);

  it("the hero hits the chosen target and every enemy strikes back", () => {
    const { state, messages } = step(pair(), { type: "attack", target: 1 }, hits());
    expect(messages.map((m) => m.params)).toMatchObject([
      { attacker: "Sito", target: SLIME_2 },
      { attacker: SLIME_1, target: "Sito" },
      { attacker: SLIME_2, target: "Sito" },
    ]);
    expect(state.phase).toMatchObject({ enemies: [{ hp: 18 }, { hp: 3 }] });
    expect(state.character?.hp).toBe(70);
  });

  it("without a target, attacks the first one standing; the fallen don't strike", () => {
    const first = step(pair(), { type: "attack", target: 0 }, hits()).state;
    const { state, messages } = step(first, { type: "attack" }, hits());
    expect(messages.map((m) => m.key)).toEqual(["battle.hit", "battle.victory", "battle.hit"]);
    expect(messages[1]?.params).toEqual({ enemy: SLIME_1 });
    expect(state.phase).toMatchObject({ kind: "battle", enemies: [{ hp: 0 }, { hp: 18 }] });
    expect(step(state, { type: "attack" }, hits()).state.phase).toMatchObject({ enemies: [{ hp: 0 }, { hp: 3 }] });
  });

  it.each([0, 2, -1, 0.5])("target %d (fallen or unknown): error, no round", (target) => {
    const s0 = pair();
    if (s0.phase.kind !== "battle") throw new Error("not in battle");
    const s1 = { ...s0, phase: { ...s0.phase, enemies: s0.phase.enemies.map((e, i) => (i === 0 ? { ...e, hp: 0 } : e)) } };
    const r = step(s1, { type: "attack", target }, never);
    expect(r.state).toBe(s1);
    expect(r.messages).toEqual([{ key: "error.noTarget", params: {}, tone: "error" }]);
  });

  it("rewards add up when the last one falls", () => {
    let state = pair();
    const rng = hits();
    for (let i = 0; i < 4; i++) state = step(state, { type: "attack" }, rng).state;
    expect(state.phase.kind).toBe("explore");
    expect(state.character).toMatchObject({ xp: 42, gold: 4, defeatedEnemies: ["slime"] });
    expect(state.log.at(-1)).toMatchObject({ key: "log.victory", params: { enemy: [SLIME_1, SLIME_2], xp: 42, gold: 4 } });
  });

  it("the enemies stop once the hero falls", () => {
    const { state, messages } = step(inBattle(["slime", "orc"], { hp: 1 }, false), { type: "attack" }, hits());
    expect(messages.map((m) => m.key)).toEqual(["battle.hit", "battle.defeat.group", "battle.defeat.2"]);
    expect(state.phase.kind).toBe("explore");
  });

  it("one flee roll escapes from the whole group", () => {
    const { state } = step(pair(), { type: "flee" }, seq(d(11)));
    expect(state.phase.kind).toBe("explore");
    expect(state.log.at(-1)).toMatchObject({ key: "log.fled", params: { enemy: [SLIME_1, SLIME_2] } });
  });
});
