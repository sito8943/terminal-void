import { describe, expect, it } from "vitest";
import { dice } from "../dice";
import { createEngine } from "../engine";
import type { GameData } from "../game-data";
import { d, heroOf, inBattle, keysOf, never, seq, TERMINAL_VOID } from "../test/helpers";
import type { BattlePhase, GameState, Skill, Spell } from "../types";
import { NO_EFFECTS } from "./constants";

/** Terminal Void with a bard's Cutting Words for its warrior (and nothing else of it), against ogres that do 5 damage. */
const { ogre } = TERMINAL_VOID.enemies;
const cutting: Skill = { id: "cutting", classes: { warrior: 1 }, cost: "reaction", uses: 2, effects: [{ do: "roll", when: "hurt", dice: dice(1, 6) }] };
const bolt: Spell = { id: "bolt", cost: 0, effects: [{ do: "damage", dice: dice(0, 1, 5), roll: "attack" }] };
const gameWith = (skills: Record<string, Skill>, spells: string[] = []): GameData => ({
  ...TERMINAL_VOID,
  skills,
  spells: { bolt },
  enemies: { ...TERMINAL_VOID.enemies, ogre: { ...ogre!, attack: { bonus: 6, count: 1, damage: dice(0, 1, 5) }, skills: [], spells, hp: 99 } },
});

const END = { type: "endTurn" } as const;
/** What the rng gives for this face of a d6. */
const d6 = (face: number): number => (face - 1) / 6 + 0.01;
const battle = (s: GameState) => s.phase as BattlePhase;
/** What the d20 has to show for the ogre to hit by exactly this much. */
const toHitBy = (over: number): number => createEngine(gameWith({})).armorClass(heroOf("warrior", 1)) - 6 + over;

function facing({ skills = { cutting }, spells = [], ogres = 1, used = {}, reactions = true }: { skills?: Record<string, Skill>; spells?: string[]; ogres?: number; used?: Record<string, number>; reactions?: boolean } = {}) {
  const engine = createEngine(gameWith(skills, spells));
  const s = inBattle(Array<"ogre">(ogres).fill("ogre"), heroOf("warrior", 1, { hp: 99 }), { effects: { ...NO_EFFECTS, used, reactions } });
  const state: GameState = { ...s, phase: { ...battle(s), enemies: Array.from({ length: ogres }, () => engine.createEnemy("ogre")) } };
  return { state, step: engine.step };
}

describe("cutRoll (Cutting Words)", () => {
  it("turns a hit into a miss, with what is left of the roll, and spends a use", () => {
    const { state, step } = facing();
    const r = step(state, END, seq(d(toHitBy(2)), d6(3)));
    expect(r.messages[0]).toMatchObject({ key: "battle.skill.cut", tone: "good", params: { hero: "Ada", skill: { ref: "skill", id: "cutting" }, less: 3, left: 1 } });
    expect(r.messages[1]).toMatchObject({ key: "battle.miss", params: { roll: toHitBy(2), bonus: 3 } });
    expect(r.state.character?.hp).toBe(99);
    expect(battle(r.state).effects.used).toEqual({ cutting: 1 });
  });

  it("may not be enough: it hits, and the use is gone", () => {
    const { state, step } = facing();
    const r = step(state, END, seq(d(toHitBy(2)), d6(2)));
    expect(keysOf(r).slice(0, 2)).toEqual(["battle.skill.cut", "battle.hit"]);
    expect(r.messages[1]).toMatchObject({ params: { bonus: 4, damage: 5 } });
    expect(r.state.character?.hp).toBe(94);
    expect(battle(r.state).effects.used).toEqual({ cutting: 1 });
  });

  it("is kept for hits it could stop: not a miss, one too good, nor a critical", () => {
    const { state, step } = facing();
    for (const roll of [toHitBy(-1), toHitBy(6), 20]) {
      const r = step(state, END, seq(d(roll)));
      expect(keysOf(r), String(roll)).not.toContain("battle.skill.cut");
      expect(battle(r.state).effects.used).toEqual({});
    }
    expect(keysOf(step(state, END, seq(d(toHitBy(5)), d6(6))))).toContain("battle.skill.cut");
  });

  it("is one reaction a round, with its uses, and only while the hero uses reactions", () => {
    const two = facing({ ogres: 2 });
    const r = two.step(two.state, END, seq(d(toHitBy(0)), d6(1), d(toHitBy(0))));
    expect(keysOf(r).slice(0, 3)).toEqual(["battle.skill.cut", "battle.miss", "battle.hit"]);
    for (const over of [{ used: { cutting: 2 } }, { reactions: false }]) {
      const { state, step } = facing(over);
      expect(keysOf(step(state, END, seq(d(toHitBy(0)))))).not.toContain("battle.skill.cut");
    }
  });

  it("nobody picks it, and it works on spells that roll to attack too", () => {
    const { state, step } = facing({ spells: ["bolt"] });
    expect(keysOf(step(state, { type: "skill", skill: "cutting" }, never))).toEqual(["error.skillPassive"]);
    const r = step(state, END, seq(d(toHitBy(0)), d6(1)));
    expect(keysOf(r).slice(0, 2)).toEqual(["battle.skill.cut", "battle.spell.miss"]);
    expect(r.state.character?.hp).toBe(99);
  });

  it("without a limit it says no uses left; the uses of a softened hit count too", () => {
    const { uses: _, ...endless } = cutting;
    const free = facing({ skills: { cutting: endless } });
    expect(free.step(free.state, END, seq(d(toHitBy(0)), d6(1))).messages[0]?.params).not.toHaveProperty("left");
    const dodge: Skill = { ...cutting, id: "dodge", uses: 1, effects: [{ do: "lessDamage", takes: 0 }] };
    const once = facing({ skills: { dodge } });
    const first = once.step(once.state, END, seq(d(19)));
    expect(first.state.character?.hp).toBe(99);
    expect(once.step(first.state, END, seq(d(19))).state.character?.hp).toBe(94);
  });
});
