import { GROUP_CORNERS } from "@terminal-void/look";
import { describe, expect, it } from "vitest";
import type { Option } from "@/shared/views";
import { besidePlaced, firstListed, placeOptions } from "./utils";

const option = (icon?: Option["icon"]): Option => ({ label: icon ?? "other", ...(icon && { icon }), effect: { kind: "continue" } });
const options = [option("goBack"), option("goForward"), option("walk"), option("camp"), option("map"), option("quests"), option("help"), option("goLeft")];

describe("placeOptions", () => {
  it("puts each group in its corner, keeping each option's index", () => {
    const { cornered, corners } = placeOptions(options, GROUP_CORNERS.desktop);
    expect(corners).toEqual({ topLeft: [5], topRight: [4, 6], bottomLeft: [], bottomRight: [7, 1, 0] });
    expect([...cornered].toSorted()).toEqual([0, 1, 4, 5, 6, 7]);
  });

  it("puts the hero's before the system ones in the phone's top bar", () => {
    expect(placeOptions(options, GROUP_CORNERS.phone).corners.topRight).toEqual([5, 4, 6]);
  });

  it("leaves everything in the list without corners", () => {
    expect(placeOptions(options, undefined).cornered.size).toBe(0);
  });
});

describe("firstListed", () => {
  it("starts the highlight on the list when it would start in a corner", () => {
    const placed = placeOptions(options, GROUP_CORNERS.desktop);
    expect(firstListed(options.length, placed)).toBe(2);
    expect(firstListed(options.length, placed, 3)).toBe(3);
    expect(firstListed(1, placed)).toBe(0);
  });
});

describe("besidePlaced", () => {
  it("goes round a corner's row, and round the pad", () => {
    const placed = placeOptions(options, GROUP_CORNERS.desktop);
    expect(besidePlaced(options, placed, 4, 1)).toBe(6);
    expect(besidePlaced(options, placed, 6, 1)).toBe(4);
    expect(besidePlaced(options, placed, 7, 1)).toBe(1);
    expect(besidePlaced(options, placed, 7, -1)).toBe(0);
    expect(besidePlaced(options, placed, 5, 1)).toBeUndefined();
    expect(besidePlaced(options, placed, 3, 1)).toBeUndefined();
  });

  it("goes along the list's icons without the ones in corners", () => {
    const icons = ["save", "map", "camp", "rest"].map((icon) => ({ ...option(icon as Option["icon"]), show: "icon" as const }));
    const placed = placeOptions(icons, GROUP_CORNERS.desktop);
    expect(besidePlaced(icons, placed, 2, 1)).toBe(3);
    expect(besidePlaced(icons, placed, 3, 1)).toBe(2);
  });
});
