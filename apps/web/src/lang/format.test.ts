import { describe, expect, it } from "vitest";
import { diceLead, diceText } from "./format";

describe("diceText", () => {
  it("shows rolled dice", () => {
    expect(diceText("1d8+1", 7)).toBe(" · 1d8+1=7");
  });

  it("leads a line with the roll", () => {
    expect(diceLead("4d6+16", 32)).toBe("🎲 4d6+16=32 · ");
    expect(diceLead("30", 30)).toBe("");
  });

  it("hides flat values and old log entries without dice", () => {
    expect(diceText("4", 4)).toBe("");
    expect(diceText(undefined, undefined)).toBe("");
  });
});
