import { expect, it } from "vitest";
import { rangeOfDice, readDice } from "./dice";

it("writes dice as the files do", () => {
  expect(["1d6", " 2D4 + 2 ", "1d8-1", "3d6+0"].map(readDice)).toEqual(["1d6", "2d4+2", "1d8-1", "3d6"]);
  expect(["", "d6", "0d6", "1d0", "6", "1d6+", "1d6+x"].map(readDice)).toEqual(Array(7).fill(undefined));
});

it("says how low and how high they roll", () => {
  expect(rangeOfDice("1d4+1")).toEqual([2, 5]);
  expect(rangeOfDice("3d6")).toEqual([3, 18]);
  expect(rangeOfDice("six")).toBeUndefined();
});
