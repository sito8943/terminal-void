import { describe, expect, it } from "vitest";
import { advantageDetail, DICE_END, DICE_START, lead, mark, plus, range, rolled, total } from "./format";

describe("format", () => {
  it("rolled: dice and result, nothing for flat or missing", () => {
    expect(rolled("1d8+1", 7)).toBe("1d8+1=7");
    expect(rolled("4", 4)).toBe("");
    expect(rolled(undefined, undefined)).toBe("");
  });

  it("advantageDetail: every d20 rolled, or what was added", () => {
    expect(advantageDetail({ roll: 14, other: 8 })).toBe("14, 8");
    expect(advantageDetail({ roll: 14, other: 8, others: "8, 3" })).toBe("14, 8, 3");
    expect([5, -5].map((flat) => advantageDetail({ roll: 14, other: 0, flat }))).toEqual(["+5", "−5"]);
  });

  it("lead: joins visible fragments, drops hidden ones", () => {
    expect(lead("🎲 14", false, "1d8+1=7")).toBe(`${DICE_START}🎲 14 · 1d8+1=7 · ${DICE_END}`);
    expect(lead(false, "")).toBe("");
  });

  it("mark wraps non-empty text only", () => {
    expect(mark("x")).toBe(`${DICE_START}x${DICE_END}`);
    expect(mark("")).toBe("");
  });

  it("bonuses and totals", () => {
    expect([plus(3), plus(-2), plus(0)]).toEqual([" + 3", " − 2", ""]);
    expect([total(14, 5), total(9, -2), total(7, 0)]).toEqual(["14 + 5 = 19", "9 − 2 = 7", "7"]);
  });

  it("range", () => {
    expect(range(1, 1)).toBe("1");
    expect(range(2, 13)).toBe("2–13");
  });
});
