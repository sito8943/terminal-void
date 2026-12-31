import { expect, it } from "vitest";
import { changedBox, joinColor, layoutEdit, menuPlaces, readLayout, splitColor } from "./utils";

it("reads only the boxes of the layout", () => {
  expect(readLayout({ desktop: { topRight: ["map"] }, button: { radius: "6", background: "#000000" } })).toEqual({ button: { background: "#000000" } });
  expect(readLayout(null)).toEqual({});
});

it("writes the whole field only when it starts or ends", () => {
  expect(layoutEdit(null, "corner", { radius: 2 })).toEqual({ path: ["layout"], value: { corner: { radius: 2 } }, was: null });
  expect(layoutEdit({ corner: {} }, "button", { radius: 2 })).toEqual({ path: ["layout", "button"], value: { radius: 2 }, was: null });
  expect(layoutEdit({ corner: {} }, "corner", null)).toEqual({ path: ["layout"], value: null, was: { corner: {} } });
  expect(layoutEdit({ corner: {}, button: {} }, "corner", null)).toEqual({ path: ["layout", "corner"], value: null, was: {} });
  expect(layoutEdit(null, "corner", null)).toBeNull();
});

it("turns a color and its opacity into one hex and back", () => {
  expect(joinColor("#1a1208", 100)).toBe("#1a1208");
  expect(joinColor("#1a1208", 80)).toBe("#1a1208cc");
  expect(joinColor("#1a1208", 0)).toBe("#1a120800");
  expect(splitColor("#1A1208cc")).toEqual({ hex: "#1a1208", opacity: 80 });
  expect(splitColor("#3a2a10")).toEqual({ hex: "#3a2a10", opacity: 100 });
  expect(splitColor(undefined)).toEqual({ hex: "#000000", opacity: 100 });
  expect(changedBox({ radius: 4 }, { radius: null })).toBeNull();
  expect(changedBox({ radius: 4 }, { background: "#000000" })).toEqual({ radius: 4, background: "#000000" });
});

it("puts the groups where the app does, and leaves the rest in the list", () => {
  const icons = { walk: [], search: [], map: [], quests: [], character: [], log: [], mainMenu: [], goForward: [] };
  const menus = { icons, hiddenOptions: ["log"], campOnly: ["character"] };
  const desktop = menuPlaces(menus, "desktop");
  expect(desktop.listed).toEqual(["walk", "search"]);
  expect(desktop.corners).toEqual({ topLeft: ["quests"], topRight: ["map", "mainMenu"], bottomLeft: [], bottomRight: [] });
  expect(desktop.pad).toBe("bottomRight");
  expect(menuPlaces(menus, "phone").corners.topRight).toEqual(["quests", "map", "mainMenu"]);
});
