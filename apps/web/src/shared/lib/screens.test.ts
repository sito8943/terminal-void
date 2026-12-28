import { SCREEN_IDS } from "@terminal-void/look";
import { expect, it } from "vitest";
import { SCREENS } from "./screens";

it("the ids the checker knows are the screens of the app", () => {
  expect([...SCREEN_IDS].toSorted()).toEqual(Object.values(SCREENS).toSorted());
});
