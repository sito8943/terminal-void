import { expect, it } from "vitest";
import { changedBox, joinColor, layoutEdit, pictureBehind, pictureTarget, readLayout, zoomAt, screenPlaces, shopOf, splitColor } from "./utils";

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
  const screen = { id: "explore", flow: "adventure" as const, options: ["walk", "goForward", "search", "map", "character", "quests", "log", "mainMenu"] };
  const desktop = screenPlaces(screen, menus, "desktop");
  expect(desktop.listed).toEqual(["walk", "search"]);
  expect(desktop.corners).toEqual({ topLeft: ["quests"], topRight: ["map", "mainMenu"], bottomLeft: [], bottomRight: [] });
  expect(desktop.pad).toBe("bottomRight");
  expect(screenPlaces(screen, menus, "phone").corners.topRight).toEqual(["quests", "map", "mainMenu"]);
  const camp = screenPlaces({ ...screen, id: "camp", options: ["character", "walk"] }, menus, "desktop");
  expect([camp.corners.topLeft, camp.listed, camp.pad]).toEqual([["character"], ["walk"], undefined]);
  const battle = screenPlaces({ id: "battle", flow: "battle", options: ["map", "walk"] }, menus, "desktop");
  expect([battle.listed, battle.corners.topRight]).toEqual([["map", "walk"], []]);
});

it("chooses the picture behind a screen as the game does", () => {
  const pictures = { screens: { menu: "menu.webp", newHero: "hero.webp", race: "race.webp" }, areas: { top: "top.webp" } };
  const base = { screen: { id: "x", flow: "start" as const }, group: undefined, place: { scenario: "yard", area: "top" }, pictures, black: null };
  expect(pictureBehind({ ...base, step: "menu" })).toBe("top.webp");
  expect(pictureBehind({ ...base, step: "race", group: "newHero" })).toBe("race.webp");
  expect(pictureBehind({ ...base, step: "name", group: "newHero" })).toBe("hero.webp");
  expect(pictureBehind({ ...base, step: "name", black: ["name"] })).toBeUndefined();
  expect(pictureBehind({ ...base, step: "race", screen: { id: "battle", flow: "battle" } })).toBe("top.webp");
});

it("changes the shared picture while every step shows it, else the step's own", () => {
  const base = { shared: "newHero", steps: ["name", "race"], step: "race", pictures: {}, isSplit: false };
  expect(pictureTarget(base)).toMatchObject({ target: "newHero", isOne: true });
  expect(pictureTarget({ ...base, isSplit: true })).toMatchObject({ target: "race", isOne: false });
  expect(pictureTarget({ ...base, pictures: { name: "n.webp" } })).toEqual({ target: "race", isOne: false, stepsWithOwn: ["name"] });
  expect(pictureTarget({ ...base, shared: undefined })).toMatchObject({ target: "race", isOne: undefined });
});

it("zooms around a point, within its limits and never leaving a gap", () => {
  const base = { width: 400, height: 200 };
  const place = { width: 400, height: 200 };
  const near = zoomAt({ zoom: 1, x: 0, y: 0 }, 2, { x: 100, y: 0 }, base, place);
  expect(near).toEqual({ zoom: 2, x: -100, y: 0 });
  expect(zoomAt(near, 100, { x: 0, y: 0 }, base, place).zoom).toBe(4);
  expect(zoomAt(near, 0.1, { x: 0, y: 0 }, base, place)).toEqual({ zoom: 0.5, x: 0, y: 0 });
  expect(zoomAt({ zoom: 1, x: 0, y: 0 }, 2, { x: 900, y: 900 }, base, place)).toEqual({ zoom: 2, x: -200, y: -100 });
});

it("has a shop where the game would", () => {
  const npcs = { ann: { room: "hall" }, bo: { room: "yard", shop: [] }, cy: { room: "hall", shop: [] } };
  expect(shopOf({ npcs, game: {} }, "hall")).toEqual({ at: "npc", npc: "cy" });
  expect(shopOf({ npcs, game: {} }, "cave")).toEqual({ at: "npc", npc: "bo" });
  expect(shopOf({ game: { shopItems: { potion: 1 }, sellValues: {} } }, "hall")).toEqual({ at: "everywhere" });
  expect(shopOf({ npcs: { ann: {} }, game: { shopItems: {}, sellValues: {} } }, "hall")).toEqual({ at: "none" });
});
