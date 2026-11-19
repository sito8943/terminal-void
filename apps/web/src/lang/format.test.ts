import { describe, expect, it } from "vitest";
import { DICE_END, DICE_START, lead, mark, range, rolled } from "./format";

describe("format", () => {
  it("rolled: dice and result, nothing for flat or missing", () => {
    expect(rolled("1d8+1", 7)).toBe("1d8+1=7");
    expect(rolled("4", 4)).toBe("");
    expect(rolled(undefined, undefined)).toBe("");
  });

  it("lead: joins visible fragments, drops hidden ones", () => {
    expect(lead("🎲 14", false, "1d8+1=7")).toBe(`${DICE_START}🎲 14 · 1d8+1=7 · ${DICE_END}`);
    expect(lead(false, "")).toBe("");
  });

  it("mark wraps non-empty text only", () => {
    expect(mark("x")).toBe(`${DICE_START}x${DICE_END}`);
    expect(mark("")).toBe("");
  });

  it("range", () => {
    expect(range(1, 1)).toBe("1");
    expect(range(2, 13)).toBe("2–13");
  });
});
