import { expect, it } from "vitest";
import { crumbsOf, addressesOf, placeWritten, suggest, withRecent, type Place } from "./places";
import type { Editing } from "./types";

const row = (table: string, id: string, name: string) => ({ path: ["content", table, id, "name"], values: { en: name } });
const source = {
  lang: "en",
  texts: [row("enemies", "slime", "Green slime"), row("enemies", "wolf", "Wolf"), row("rooms", "old_mill", "The old mill"), row("items", "slime_jelly", "Jelly")],
  data: { enemies: { slime: {}, wolf: {} }, items: { slime_jelly: {} }, rooms: { old_mill: {} } },
} as unknown as Pick<Editing, "data" | "texts" | "lang">;

it("every part and every thing of them, the rooms of the map too, is a place", () => {
  const places = addressesOf(source);
  const typed = places.map((place) => place.typed);
  expect(typed.slice(0, 3)).toEqual(["map", "areas", "scenarios"]);
  expect(typed).toContain("enemies/slime");
  expect(typed).toContain("map/old_mill");
  expect(places.find((place) => place.address === "/enemies/slime")?.name).toBe("Green slime");
});

it("the places that start with what is written come first, then those that have it, in the order they are shown", () => {
  const places = addressesOf(source);
  expect(suggest(places, "slime").map((place) => place.typed)).toEqual(["enemies/slime", "items/slime_jelly"]);
  expect(suggest(places, "ENEM").map((place) => place.typed)).toEqual(["enemies", "enemyTypes", "enemies/slime", "enemies/wolf"]);
  expect(suggest(places, "mill").map((place) => place.typed)).toEqual(["map/old_mill"]);
  expect(suggest(places, "nothing like it")).toEqual([]);
  expect(suggest(places, "enemies/w").map((place) => place.typed)).toEqual(["enemies/wolf"]);
});

it("it shows no more than the limit, and everything when nothing is written", () => {
  const many: Place[] = Array.from({ length: 30 }, (_, n) => ({ address: `/a/${n}`, typed: `a/${n}`, name: `A${n}`, id: `${n}` }));
  expect(suggest(many, "a")).toHaveLength(10);
  expect(suggest(many, "  ", 4)).toHaveLength(4);
});

it("what is written is a place when it names one", () => {
  const places = addressesOf(source);
  expect(placeWritten(places, "/Enemies/Slime/")?.address).toBe("/enemies/slime");
  expect(placeWritten(places, "enemies/ghost")).toBeUndefined();
});

it("the crumbs are the part and what is open in it", () => {
  expect(crumbsOf(source, { view: "enemies", item: undefined })).toEqual([{ label: "Enemies", address: "/enemies" }]);
  expect(crumbsOf(source, { view: "enemies", item: "slime" })).toEqual([
    { label: "Enemies", address: "/enemies" },
    { label: "Green slime", address: "/enemies/slime" },
  ]);
  // The map is what Explore shows, as a flow inside a flow.
  expect(crumbsOf(source, { view: "map", item: "old_mill" }).map(({ label }) => label)).toEqual(["Screens", "Explore", "Map", "The old mill"]);
});

it("the last places come newest first, once each, a few", () => {
  expect(withRecent(["/a", "/b", "/c"], "/b")).toEqual(["/b", "/a", "/c"]);
  expect(withRecent(["/a", "/b"], "/c", 2)).toEqual(["/c", "/a"]);
});
