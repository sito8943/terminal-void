import { expect, it } from "vitest";
import { addressOf, placeIn } from "./routes";

it("each part of the studio, and what is open in it, has its address", () => {
  expect(addressOf("enemies")).toBe("/enemies");
  expect(addressOf("map", "old_mill")).toBe("/map/old_mill");
  expect(placeIn(addressOf("items", "50% / off"))).toEqual({ view: "items", item: "50% / off" });
  expect(placeIn("/texts/")).toEqual({ view: "texts", item: undefined });
});

it("an address nobody has opens the first part", () => {
  for (const path of ["/", "/nothing/here", "/constructor"]) expect(placeIn(path)).toEqual({ view: "map", item: undefined });
  expect(placeIn("/map/%")).toEqual({ view: "map", item: undefined });
});
