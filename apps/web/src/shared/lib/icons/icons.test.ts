import { describe, expect, it } from "vitest";
import type { Option, ScreenView } from "@/shared/views";
import { ICONS, SVG_ADDRESS } from "./constants";
import { besideInRow, drawingOf, iconsLast, pathOf, pictureOf, showOf, sizeOf, wantsWide } from "./utils";

const option = (label: string, extra: Partial<Option> = {}): Option => ({ label, effect: { kind: "save" }, ...extra });

it.each(Object.entries(ICONS))("%s is 16×16", (_, drawing) => {
  expect(drawing).toHaveLength(16);
  for (const row of drawing) expect(row).toMatch(/^[#.]{16}$/);
});

describe("showOf", () => {
  it("a game that says nothing keeps its options as text", () => {
    expect(showOf({ icon: "save" }, {})).toBe("text");
  });

  it("each option as the game says, or its default", () => {
    const looks = { default: "both", save: "icon", log: "text", camp: { icon: ICONS.rest } } as const;
    expect(showOf({ icon: "save" }, looks)).toBe("icon");
    expect(showOf({ icon: "log" }, looks)).toBe("text");
    expect(showOf({ icon: "camp" }, looks)).toBe("both");
    expect(showOf({}, looks)).toBe("text");
  });

  it("an option with more to say keeps its text", () => {
    expect(showOf({ icon: "save", detail: "x" }, { save: "icon" })).toBe("both");
  });

  it("a screen can show one with its name where the game draws it alone", () => {
    expect(showOf({ icon: "newGame", show: "both" }, { newGame: "icon" })).toBe("both");
  });
});

it("a game can bring its own drawing", () => {
  expect(drawingOf("camp", { camp: { icon: ["#."] } })).toEqual(["#."]);
  expect(drawingOf("camp", { camp: "both" })).toBe(ICONS.camp);
});

it("an icon has its own size, or the one for all, or the app's", () => {
  expect(sizeOf("map", { size: 28, map: { size: 36 } })).toBe(36);
  expect(sizeOf("log", { size: 28, log: "both" })).toBe(28);
  expect(sizeOf("map", { map: { wide: true } })).toBeUndefined();
  expect(sizeOf("map", { map: { size: -1 } })).toBeUndefined();
  expect(sizeOf("map", undefined)).toBeUndefined();
});

it("a game can ask for wide buttons", () => {
  expect(wantsWide("walk", { walk: { wide: true } })).toBe(true);
  expect(wantsWide("walk", { walk: "both" })).toBe(false);
  expect(wantsWide("walk", undefined)).toBe(true); // Terminal Void's own choice
});

it("draws each run of squares", () => {
  expect(pathOf(["##.#", "....", ".#.."])).toBe("M0 0h2v1h-2zM3 0h1v1h-1zM1 2h1v1h-1z");
});

it("options that are only an icon go last, and the highlight stays on its option", () => {
  const view: ScreenView = { title: "", tone: "info", lines: [], options: [option("Save", { icon: "save" }), option("A"), option("B")], startAt: 1 };
  const gathered = iconsLast(view, { save: "icon" });
  expect(gathered.options.map((o) => o.label)).toEqual(["A", "B", "Save"]);
  expect(gathered.startAt).toBe(0);
  expect(iconsLast(view, { save: "both" })).toBe(view);
});

it("left and right move along the row of icons, round its ends, and nowhere else", () => {
  const options = [option("Walk"), option("Camp", { icon: "camp" }), option("Map", { icon: "map" }), option("Help", { icon: "help" })];
  const looks = { default: "icon" } as const;
  expect([1, 2, 3].map((i) => besideInRow(options, i, 1, looks))).toEqual([2, 3, 1]);
  expect([1, 2, 3].map((i) => besideInRow(options, i, -1, looks))).toEqual([3, 1, 2]);
  expect(besideInRow(options, 0, 1, looks)).toBeUndefined();
  expect(besideInRow(options, 2, 1, {})).toBeUndefined();
  expect(besideInRow(options.slice(0, 2), 1, 1, looks)).toBeUndefined();
});

it("a game's picture of an icon, if it has one", () => {
  expect(pictureOf("map", { map: { src: "map.svg" } })).toBe("map.svg");
  expect(pictureOf("log", { map: { src: "map.svg" } })).toBeUndefined();
  expect(pictureOf("map", {})).toBeUndefined();
});

it("tells an svg by its address, also built into the page or with a version", () => {
  for (const address of ["/a/map.svg", "asset://localhost/map.SVG?v=2", "data:image/svg+xml,%3csvg/%3e"]) expect(address).toMatch(SVG_ADDRESS);
  for (const address of ["/a/map.png", "/svg/map.webp", "data:image/png;base64,x"]) expect(address).not.toMatch(SVG_ADDRESS);
});
