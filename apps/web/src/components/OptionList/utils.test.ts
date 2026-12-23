import { describe, expect, it } from "vitest";
import { createCharacter } from "../../lib/engine";
import { LOCALES } from "../../lang";
import { shopView } from "../../views/shopView";
import { fullRows, isWide, labelParts } from "./utils";

describe("labelParts", () => {
  it("splits columns, not words", () => {
    expect(labelParts("Skeleton 1  HP 8/13   AC: 14")).toEqual(["Skeleton 1", "HP 8/13", "AC: 14"]);
    expect(labelParts("End turn")).toEqual(["End turn"]);
  });

  it.each(["en", "es"] as const)("every shop offer has a name, a description and a price (%s)", (lang) => {
    const offers = shopView(LOCALES[lang], createCharacter("Ada", "mage")).options.slice(0, -1);
    expect(offers.map((o) => labelParts(o.label).length)).toEqual(offers.map(() => 3));
  });
});

it("options with a detail or a long label take the whole width", () => {
  expect(isWide({ label: "Attack" })).toBe(false);
  expect(isWide({ label: "Attack", detail: "x" })).toBe(true);
  expect(isWide({ label: "Warrior  HP 12   Armor 17  Sword · 1d8 (1–8)" })).toBe(true);
});

it("a button left alone in its row takes all of it", () => {
  const [short, wide] = [{ label: "Walk" }, { label: "Force", detail: "x" }];
  expect(fullRows([short])).toEqual([true]);
  expect(fullRows([short, short])).toEqual([false, false]);
  // The list closes gaps, so a pair can have a wide one between.
  expect(fullRows([short, wide, short])).toEqual([false, true, false]);
  expect(fullRows([short, wide, short, short])).toEqual([false, true, false, true]);
});
