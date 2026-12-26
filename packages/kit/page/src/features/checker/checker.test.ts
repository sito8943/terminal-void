import { expect, it } from "vitest";
import { addressOfText } from "./utils";

const at = (where: string) => addressOfText({ where, level: "error", message: "" });

it("a text is written on its screen, the page of its thing, or its room", () => {
  expect(at("texts.es.words.ui.titles.title")).toBe("/screens/home");
  expect(at("texts.en.story.explore.nothing.2")).toBe("/screens/explore");
  expect(at("texts.en.content.titles.wraith_slayer")).toBe("/screens/ending");
  expect(at("texts.en.content.enemies.slime.name")).toBe("/enemies/slime");
  expect(at("texts.en.content.rooms.old_mill.description")).toBe("/map/old_mill");
  expect(at("texts.en.content.attacks.bite")).toBe("/enemies");
  expect(at("texts.en.content.pets.cat")).toBe("/screens");
});
