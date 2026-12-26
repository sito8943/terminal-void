import { expect, it } from "vitest";
import { advantageOf, chanceOf, chanceWith, eventChance, eventLimits, eventsOf, withEventMax } from "./utils";

const TABLE = [["surprise", 1], ["battle", 13], ["nothing", 18], ["treasure", 20]];
const rows = eventsOf(TABLE) ?? [];

it("says how often a d20 does it", () => {
  expect(chanceOf("from", 20)).toBe(5);
  expect(chanceOf("from", 11)).toBe(50);
  expect(chanceOf("upTo", 3)).toBe(15);
  expect(chanceOf("upTo", 0)).toBe(0);
  expect(chanceOf("exactly", 20)).toBe(5);
});

it("says what a second d20 does to a chance", () => {
  expect([50, 100, 0].map((percent) => chanceWith("advantage", percent, 2))).toEqual([75, 100, 0]);
  expect([50, 100, 0].map((percent) => chanceWith("disadvantage", percent, 2))).toEqual([25, 100, 0]);
  expect([chanceWith("advantage", 10, 2), chanceWith("advantage", 10, 3)]).toEqual([19, 27.1]);
});

it("reads how the game does advantage, two d20 if it doesn't say", () => {
  expect([undefined, { dice: 3 }, { bonus: 5 }].map(advantageOf)).toEqual([{ way: "dice", amount: 2 }, { way: "dice", amount: 3 }, { way: "bonus", amount: 5 }]);
});

it("says how often each result of exploring comes, 100% in all", () => {
  expect(rows.map((_, i) => eventChance(rows, i))).toEqual([5, 60, 25, 10]);
});

it("keeps each result between its neighbours", () => {
  expect(rows.slice(0, -1).map((_, i) => eventLimits(rows, i))).toEqual([{ min: 0, max: 12 }, { min: 2, max: 17 }, { min: 14, max: 19 }]);
});

it("writes the table back with one number changed, and the last one at 20", () => {
  expect(withEventMax(rows, 1, 10)).toEqual([["surprise", 1], ["battle", 10], ["nothing", 18], ["treasure", 20]]);
  expect(withEventMax([{ kind: "battle", max: 5 }, { kind: "nothing", max: 15 }], 0, 6)).toEqual([["battle", 6], ["nothing", 20]]);
});

it("reads no table that has a mistake", () => {
  for (const table of [undefined, {}, [], [["battle"]], [["battle", "x"]], [3]]) expect(eventsOf(table)).toBeUndefined();
});
