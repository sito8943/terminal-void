import { describe, expect, it } from "vitest";
import { seq } from "../test/helpers";
import { dice, diceAverage, flat, formatDice, rollDice } from "./dice";

describe("dice", () => {
  it("rolls NdS+B within range", () => {
    expect(rollDice(seq(0), dice(3, 6, 2))).toBe(5);
    expect(rollDice(seq(0.99), dice(3, 6, 2))).toBe(20);
  });

  it("flat values use no randomness", () => {
    const rng = () => {
      throw new Error("no roll");
    };
    expect(rollDice(rng, flat(4))).toBe(4);
  });

  it("averages", () => {
    expect(diceAverage(dice(1, 8, 1))).toBe(5.5);
    expect(diceAverage(dice(2, 8, 1))).toBe(10);
    expect(diceAverage(flat(4))).toBe(4);
  });

  it("formats standard notation", () => {
    expect(formatDice(dice(1, 8, 1))).toBe("1d8+1");
    expect(formatDice(dice(2, 6))).toBe("2d6");
    expect(formatDice(dice(1, 4, -1))).toBe("1d4-1");
    expect(formatDice(flat(4))).toBe("4");
  });
});
