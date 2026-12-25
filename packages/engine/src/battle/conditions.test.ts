import { describe, expect, it } from "vitest";
import { d, heroOf, inBattle, keysOf, never, seq, step } from "../test/helpers";
import type { BattlePhase, GameState } from "../types";
import { combine, conditionAdvantage } from "./conditions";
import { NO_EFFECTS } from "./constants";

const battle = (s: GameState) => s.phase as BattlePhase;
const SHOVE = { type: "skill", skill: "shove", target: 0 } as const;
const ATTACK = { type: "attack" } as const;
const END = { type: "endTurn" } as const;

describe("prone", () => {
  it("advantage and disadvantage cancel; a prone target is easy up close and hard from afar; a prone attacker attacks worse", () => {
    expect([combine(1, -1), combine(1, 0, 1), combine(0, -1), combine()]).toEqual([0, 1, -1, 0]);
    expect([conditionAdvantage(false, true, false), conditionAdvantage(false, true, true), conditionAdvantage(true, false, false), conditionAdvantage(true, true, false)]).toEqual([1, -1, -1, 0]);
  });

  it("the warrior's Shove: the enemy saves with its best of STR and DEX against 8 + STR + proficiency, or falls", () => {
    // DC 8 + 3 + 2 = 13; the ogre's STR 19 saves at +4.
    const s0 = inBattle("ogre", heroOf("warrior", 1));
    const kept = step(s0, SHOVE, seq(d(9)));
    expect(kept.messages[0]).toMatchObject({ key: "battle.condition.resist", params: { condition: "prone", roll: 9, bonus: 4, dc: 13 } });
    const down = step(s0, SHOVE, seq(d(8)));
    expect(down.messages[0]).toMatchObject({ key: "battle.condition.gain", params: { target: { ref: "enemy", id: "ogre" }, roll: 8 } });
    expect(battle(down.state)).toMatchObject({ effects: { conditions: { 0: ["prone"] } }, budget: { bonus: false } });
    // Hitting it up close: advantage.
    expect(step(down.state, ATTACK, seq(d(3), d(12), 0)).messages[0]).toMatchObject({ params: { roll: 12, other: 3, advantage: 1 } });
    // Shoving it again does nothing.
    expect(keysOf(step(inBattle("ogre", heroOf("warrior", 1), { effects: { ...NO_EFFECTS, conditions: { 0: ["prone"] } } }), SHOVE, never))).toEqual(["error.alreadyProne"]);
  });

  it("a prone enemy stands up at the start of its turn", () => {
    const s0 = inBattle("ogre", heroOf("warrior", 1), { effects: { ...NO_EFFECTS, conditions: { 0: ["prone"] } } });
    const r = step(s0, END, seq(d(1)));
    expect(r.messages[0]).toMatchObject({ key: "battle.condition.end", params: { target: { ref: "enemy", id: "ogre" }, condition: "prone" } });
    expect(battle(r.state).effects.conditions[0]).toEqual([]);
  });

  it("the wolf's Bite knocks the hero down unless they save (STR, DC 11); others hit them more easily; they stand up on their turn", () => {
    const s0 = inBattle(["wolf", "wolf"], heroOf("warrior", 1, { hp: 99 }));
    // The first wolf hits (15) and the warrior's STR save (+3) makes 7 + 3 < 11: down. The second wolf rolls twice (advantage).
    const r = step(s0, END, seq(d(15), 0, d(7), d(4), d(16), 0, d(20)));
    expect(keysOf(r).slice(0, 4)).toEqual(["battle.hit", "battle.condition.gain", "battle.hit", "battle.condition.end"]);
    expect(r.messages[2]).toMatchObject({ params: { roll: 16, other: 4, advantage: 1 } });
    expect(battle(r.state).effects.heroConditions).toEqual([]);
    // Saving keeps them on their feet.
    expect(keysOf(step(s0, END, seq(d(15), 0, d(8), d(1), d(1))))[1]).toBe("battle.condition.resist");
  });
});
