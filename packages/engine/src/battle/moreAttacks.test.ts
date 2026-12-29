import { describe, expect, it } from "vitest";
import { createEngine } from "../engine";
import type { GameData } from "../game-data";
import { d, heroOf, inBattle, keysOf, never, seq, TERMINAL_VOID } from "../test/helpers";
import type { BattlePhase, GameState, Skill } from "../types";
import { FULL_BUDGET, NO_EFFECTS } from "./constants";

/** Terminal Void with a monk's skills for its warrior, and nothing else of it. */
const flurry: Skill = { id: "flurry", classes: { warrior: 1 }, target: "self", cost: "bonus", uses: 1, effects: [{ do: "moreAttacks", count: 2 }] };
const double: Skill = { id: "double", classes: { warrior: 5 }, target: "self", cost: "passive", effects: [{ do: "attacks", count: 2 }] };
const GAME: GameData = { ...TERMINAL_VOID, skills: { flurry, double }, conditions: { charmed: { id: "charmed", cantAttack: true } } };
const { step } = createEngine(GAME);

const ATTACK = { type: "attack" } as const;
const FLURRY = { type: "skill", skill: "flurry" } as const;
const budget = (s: GameState) => (s.phase as BattlePhase).budget;
const facing = (level = 1, phase: Partial<BattlePhase> = {}) => inBattle("ogre", heroOf("warrior", level, { inventory: [] }), phase);

describe("moreAttacks (Flurry of Blows)", () => {
  it("gives attacks on top of the action, for the bonus action", () => {
    const r = step(facing(), FLURRY, never);
    expect(r.messages).toMatchObject([{ key: "battle.skill.attacks", tone: "good", params: { hero: "Ada", skill: { ref: "skill", id: "flurry" }, count: 2 } }]);
    expect(budget(r.state)).toEqual({ ...FULL_BUDGET, bonus: false, attacks: 2 });
    expect(keysOf(step(r.state, FLURRY, never))).toEqual(["error.skillSpent"]);
  });

  it("they are spent before the action, which keeps all of its own", () => {
    let s = step(facing(5), FLURRY, never).state;
    const left: [number, number][] = [];
    for (let n = 0; n < 3; n++) {
      s = step(s, ATTACK, seq(d(1))).state;
      left.push([budget(s).attacks, budget(s).actions]);
    }
    expect(left).toEqual([[1, 1], [0, 1], [1, 0]]);
  });

  it("works after the action too, and the turn passes once they are spent", () => {
    const after = step(facing(), ATTACK, seq(d(1)));
    expect(keysOf(after)).toEqual(["battle.miss"]);
    const second = step(step(after.state, FLURRY, never).state, ATTACK, seq(d(1)));
    expect(budget(second.state)).toMatchObject({ actions: 0, attacks: 1 });
    expect(keysOf(step(second.state, ATTACK, seq(d(1), d(1))))).toContain("battle.turn");
  });

  it("is refused to one who can't attack", () => {
    const charmed = facing(1, { effects: { ...NO_EFFECTS, heroConditions: ["charmed"] } });
    expect(step(charmed, FLURRY, never)).toMatchObject({ state: charmed, messages: [{ key: "error.cantAttack" }] });
  });
});
