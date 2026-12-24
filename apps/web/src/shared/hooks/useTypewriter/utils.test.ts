import { describe, expect, it } from "vitest";
import type { Cursor, TypewriterLine } from "./types";
import { advance, isDone, reveal } from "./utils";

const lines: TypewriterLine[] = [
  { id: 3, text: "ab" },
  { id: 4, text: "> 1", instant: true },
  { id: 5, text: "c" },
];

const run = (from: Cursor, steps: number) => {
  let c = from;
  for (let i = 0; i < steps; i++) c = advance(lines, c);
  return c;
};

describe("typewriter", () => {
  it("types one character per step", () => {
    expect(run({ id: 3, char: 0 }, 1)).toEqual({ id: 3, char: 1 });
    expect(reveal(lines[0]!, { id: 3, char: 1 })).toBe("a");
  });

  it("hides lines after the cursor and shows the ones before", () => {
    const c = { id: 4, char: 0 };
    expect(reveal(lines[0]!, c)).toBe("ab");
    expect(reveal(lines[2]!, c)).toBeNull();
  });

  it("instant lines appear in one step", () => {
    expect(run({ id: 3, char: 2 }, 1)).toEqual({ id: 4, char: 3 });
  });

  it("finishes at the end of the last line", () => {
    const end = run({ id: 3, char: 0 }, 10);
    expect(end).toEqual({ id: 5, char: 1 });
    expect(isDone(lines, end)).toBe(true);
    expect(isDone(lines, { id: 5, char: 0 })).toBe(false);
  });

  it("resumes when new lines arrive", () => {
    const more = [...lines, { id: 6, text: "d" }];
    expect(isDone(more, { id: 5, char: 1 })).toBe(false);
    expect(advance(more, { id: 5, char: 1 })).toEqual({ id: 6, char: 0 });
  });

  it("survives trimmed history (cursor line no longer present)", () => {
    expect(advance(lines, { id: 1, char: 9 })).toEqual({ id: 3, char: 0 });
  });

  it("steps over emoji in one go (no half characters)", () => {
    const emoji: TypewriterLine[] = [{ id: 0, text: "🎲 7" }];
    expect(advance(emoji, { id: 0, char: 0 })).toEqual({ id: 0, char: 2 });
    expect(advance(emoji, { id: 0, char: 2 })).toEqual({ id: 0, char: 3 });
  });

  it("empty history is done", () => {
    expect(isDone([], { id: 0, char: 0 })).toBe(true);
  });
});
