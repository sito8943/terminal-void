import { describe, expect, it } from "vitest";
import { createCharacter } from "@/shared/lib/engine";
import { LOCALES } from "@/lang";
import { campView } from "./campView";

const icons = (hidden: readonly "log"[]) => campView(LOCALES.en, createCharacter("Ada", "warrior"), 0, hidden).options.map((o) => o.icon);

describe("campView", () => {
  it("leaves out what the game hides", () => {
    expect(icons([])).toContain("log");
    expect(icons(["log"])).toEqual(icons([]).filter((icon) => icon !== "log"));
  });
});
