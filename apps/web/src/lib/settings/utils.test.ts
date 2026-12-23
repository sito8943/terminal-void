import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS } from "./constants";
import { nextOf, nextVolume, parseSettings } from "./utils";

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

  it("loads settings from before the tips, and keeps only tips it knows", () => {
    expect(parseSettings(JSON.stringify({ textSpeed: "fast" }))).toMatchObject({ tips: true, seenTips: [] });
    expect(parseSettings(JSON.stringify({ tips: false, seenTips: ["camp", "nope", 3] }))).toMatchObject({ tips: false, seenTips: ["camp"] });
    expect(parseSettings(JSON.stringify({ tips: "no", seenTips: "camp" }))).toEqual(DEFAULT_SETTINGS);
  });

  it("reads language, text speed and screen effects, and rejects unknown ones", () => {
    const chosen = { lang: "es", textSpeed: "fast", battleLog: "last", effects: false };
    expect(parseSettings(JSON.stringify(chosen))).toMatchObject(chosen);
    expect(parseSettings(JSON.stringify({ lang: "toString", textSpeed: 3, battleLog: "some", effects: "no" }))).toEqual(DEFAULT_SETTINGS);
  });
});

it("values go round", () => {
  expect([nextOf(["a", "b"], "a"), nextOf(["a", "b"], "b")]).toEqual(["b", "a"]);
  expect([nextVolume([20, 60, 100], 60), nextVolume([20, 60, 100], 100), nextVolume([20, 60, 100], 35)]).toEqual([100, 20, 60]);
});
