import { expect, it } from "vitest";
import { filterOptions, flatOptions, readNumber, stepOption } from "./utils";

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

const ROOMS = [
  { value: "", label: "Nowhere" },
  { label: "Forest", options: [{ value: "deep-wood", label: "Árbol Hueco" }, { value: "glade", label: "Glade", disabled: true }] },
  { value: "cellar", label: "Cellar" },
];
const found = (typed: string) => flatOptions(filterOptions(ROOMS, typed)).map(({ value }) => value);

it("finds options by any part of the label or the id, without case or accents", () => {
  expect(found("ARBOL")).toEqual(["deep-wood"]);
  expect(found("p-wo")).toEqual(["deep-wood"]);
  expect(found("ell")).toEqual(["cellar"]);
  expect(found("  ")).toEqual(["", "deep-wood", "glade", "cellar"]);
  expect(found("dragon")).toEqual([]);
});

it("keeps a group only while it has what is searched", () => {
  expect(filterOptions(ROOMS, "glade")).toEqual([{ label: "Forest", options: [{ value: "glade", label: "Glade", disabled: true }] }]);
  expect(filterOptions(ROOMS, "cellar")).toEqual([{ value: "cellar", label: "Cellar" }]);
});

it("moves over the options that can be picked, going round", () => {
  const options = flatOptions(ROOMS);
  expect([stepOption(options, -1, 1), stepOption(options, -1, -1), stepOption(options, 1, 1), stepOption(options, 3, 1)]).toEqual([0, 3, 3, 0]);
  expect(stepOption([{ value: "a", label: "A", disabled: true }], -1, 1)).toBe(-1);
  expect(stepOption([], -1, 1)).toBe(-1);
});
