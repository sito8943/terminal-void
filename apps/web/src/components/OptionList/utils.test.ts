import { describe, expect, it } from "vitest";
import { createCharacter } from "@terminal-void/engine";
import { LOCALES } from "../../lang";
import { shopView } from "../../views/shopView";
import { labelParts } from "./utils";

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
