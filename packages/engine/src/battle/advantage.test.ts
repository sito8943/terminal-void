import { describe, expect, it } from "vitest";
import type { GameData } from "../game-data";
import { deserialize, serialize } from "../save";
import { d, heroOf, inBattle, seq, TERMINAL_VOID } from "../test/helpers";
import { step } from "../step";
import type { AdvantageRule } from "./types";
import { NO_EFFECTS } from "./constants";
import { rollAttack, rollD20 } from "./utils";

const gameWith = (advantage?: AdvantageRule): GameData => ({ ...TERMINAL_VOID, rules: { ...TERMINAL_VOID.rules, ...(advantage && { advantage }) } });

describe("what advantage does is the game's", () => {
  it("two d20 if the rules don't say", () => {
    expect(rollD20(gameWith(), seq(d(6), d(15)), 1)).toEqual({ roll: 15, other: 6, advantage: 1 });
    expect(rollD20(gameWith(), seq(d(6), d(15)), -1)).toEqual({ roll: 6, other: 15, advantage: -1 });
  });

  it("more d20: the best or the worst counts, and the rest are told", () => {
    const three = gameWith({ dice: 3 });
    expect(rollD20(three, seq(d(6), d(15), d(9)), 1)).toEqual({ roll: 15, other: 9, others: "9, 6", advantage: 1 });
    expect(rollD20(three, seq(d(6), d(15), d(9)), -1)).toEqual({ roll: 6, other: 9, others: "9, 15", advantage: -1 });
    expect(rollD20(three, seq(d(6)))).toEqual({ roll: 6, other: 0, advantage: 0 });
  });

  it("a fixed number goes to the bonus, while a critical hit and a sure miss look at the die alone", () => {
    const five = gameWith({ bonus: 5 });
    const roll = (die: number, advantage: 1 | -1) => rollAttack(five, seq(d(die)), 2, 15, undefined, advantage);
    expect(roll(8, 1)).toMatchObject({ result: "hit", check: { roll: 8, bonus: 7, flat: 5, other: 0 } });
    expect(roll(17, -1)).toMatchObject({ result: "miss", check: { roll: 17, bonus: -3, flat: -5 } });
    expect([roll(20, -1).result, roll(16, 1).result, rollAttack(five, seq(d(1)), 30, 5, undefined, 1).result]).toEqual(["crit", "hit", "miss"]);
  });

  it("a saved battle keeps the detail of its rolls", () => {
    const battle = inBattle("ogre", heroOf("warrior", 1), { effects: { ...NO_EFFECTS, conditions: { 0: ["prone"] } } });
    const { state, messages } = step(gameWith({ dice: 3 }), battle, { type: "attack" }, seq(d(3), d(12), d(7), 0));
    expect(messages[0]).toMatchObject({ params: { roll: 12, others: "7, 3" } });
    expect(deserialize(TERMINAL_VOID, serialize(state))?.log).toEqual(state.log);
  });
});
