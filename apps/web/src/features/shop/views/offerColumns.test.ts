import { describe, expect, it } from "vitest";
import { LOCALES } from "@/lang";
import { labelParts } from "@/shared/components/OptionList/utils";
import { createCharacter } from "@/shared/lib/engine";
import { shopView } from "./shopView";

describe("the shop's options in the option list", () => {
  it.each(["en", "es"] as const)("every shop offer has a name, a description and a price (%s)", (lang) => {
    const offers = shopView(LOCALES[lang], createCharacter("Ada", "mage")).options.slice(0, -1);
    expect(offers.map((o) => labelParts(o.label).length)).toEqual(offers.map(() => 3));
  });
});
