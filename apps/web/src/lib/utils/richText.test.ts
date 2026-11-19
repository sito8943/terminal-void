import { describe, expect, it } from "vitest";
import { mark } from "../../lang/format";
import { parseMarked, segments } from "./richText";

const line = parseMarked(`${mark("🎲 14 · ")}Sito hits Wolf.`);

describe("richText", () => {
  it("strips markers and records the dice range", () => {
    expect(line.text).toBe("🎲 14 · Sito hits Wolf.");
    expect(line.spans).toEqual([{ start: 0, end: "🎲 14 · ".length }]);
  });

  it("plain text has no spans", () => {
    expect(parseMarked("Nothing happens.")).toEqual({ text: "Nothing happens.", spans: [] });
  });

  it("segments the visible part only (typewriter)", () => {
    expect(segments(line, 4)).toEqual([{ text: "🎲 1", dice: true }]); // 🎲 is 2 UTF-16 units
    expect(segments(line)).toEqual([
      { text: "🎲 14 · ", dice: true },
      { text: "Sito hits Wolf.", dice: false },
    ]);
  });

  it("whole-line dice", () => {
    expect(segments(parseMarked(mark("🎲 Watch roll: 7")))).toEqual([{ text: "🎲 Watch roll: 7", dice: true }]);
  });
});
