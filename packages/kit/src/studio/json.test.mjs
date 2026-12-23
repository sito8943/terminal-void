import { expect, it } from "vitest";
import { setIn, valueAt } from "./json.mjs";

const source = `{
  "a": { "x": "one", "y": [1, 2] },

  "lines": [
    "first",
    "second"
  ],
  "quote": "a \\"brace\\" } , here"
}
`;

it("changes one value and nothing else", () => {
  expect(setIn(source, ["a", "x"], 'two "2" \n')).toBe(source.replace('"one"', '"two \\"2\\" \\n"'));
  expect(setIn(source, ["quote"], "b")).toBe(source.replace('"a \\"brace\\" } , here"', '"b"'));
  expect(setIn(source, ["a"], { z: [true, null], w: {} })).toBe(source.replace('{ "x": "one", "y": [1, 2] }', '{ "z": [true, null], "w": {} }'));
});

it("keeps a list as it was written", () => {
  expect(setIn(source, ["lines"], ["only"])).toBe(source.replace('"first",\n    "second"', '"only"'));
  expect(setIn(source, ["lines"], ["a", "b", "c"])).toBe(source.replace('"first",\n    "second"', '"a",\n    "b",\n    "c"'));
  expect(setIn(source, ["a", "y"], [3])).toBe(source.replace("[1, 2]", "[3]"));
});

it("adds what is missing on the way, shaped like its neighbours", () => {
  expect(setIn(source, ["a", "z"], 3)).toBe(source.replace("[1, 2] }", '[1, 2], "z": 3 }'));
  expect(setIn(source, ["new", "deep"], "v")).toBe(source.replace(', here"\n}', ', here",\n  "new": { "deep": "v" }\n}'));
  expect(setIn("{}", ["a"], 1)).toBe('{ "a": 1 }');
});

it("takes out the first, a middle, the last and the only one", () => {
  expect(setIn(source, ["a", "x"], undefined)).toBe(source.replace('"x": "one", ', ""));
  expect(setIn(source, ["a", "y"], undefined)).toBe(source.replace(', "y": [1, 2]', ""));
  expect(JSON.parse(setIn(source, ["lines"], undefined))).toEqual({ a: { x: "one", y: [1, 2] }, quote: 'a "brace" } , here' });
  expect(setIn('{ "a": { "b": 1 } }', ["a", "b"], undefined)).toBe('{ "a": {} }');
  expect(setIn(source, ["nothing", "here"], undefined)).toBe(source);
});

it("doesn't go through something that isn't a table", () => {
  expect(() => setIn(source, ["quote", "x"], 1)).toThrow("quote is not a table");
  expect(() => setIn(source, ["lines", "0"], 1)).toThrow("lines is not a table");
  expect(valueAt({ a: 1 }, ["toString"])).toBeUndefined();
});
