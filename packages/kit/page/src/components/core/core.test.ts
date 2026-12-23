import { expect, it } from "vitest";
import { readNumber } from "./utils";

it("reads the numbers people write", () => {
  expect(["12", " 7 ", "+3", "-2"].map((text) => readNumber(text, {}))).toEqual([12, 7, 3, -2]);
  expect(["1,5", ".5", "2."].map((text) => readNumber(text, { isDecimal: true }))).toEqual([1.5, 0.5, 2]);
});

it("tells nothing written from something that doesn't fit", () => {
  expect(readNumber(" ", {})).toBeNull();
  expect(readNumber(" ", { isRequired: true })).toBeUndefined();
  expect(["1.5", "0x10", "1e3", "ten", "--1", "."].map((text) => readNumber(text, {}))).toEqual(Array(6).fill(undefined));
  expect(["0", "5", "10", "11"].map((text) => readNumber(text, { min: 5, max: 10 }))).toEqual([undefined, 5, 10, undefined]);
});
