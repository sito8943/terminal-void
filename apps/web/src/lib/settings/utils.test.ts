import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS } from "./constants";
import { parseSettings } from "./utils";

describe("parseSettings", () => {
  it("defaults when missing or broken", () => {
    expect(parseSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings("not json")).toEqual(DEFAULT_SETTINGS);
  });

  it("keeps valid stored values and ignores the rest", () => {
    const s = parseSettings(JSON.stringify({ dice: { damage: false, attack: "no", bogus: false } }));
    expect(s.dice.damage).toBe(false);
    expect(s.dice.attack).toBe(true);
    expect("bogus" in s.dice).toBe(false);
  });
});
