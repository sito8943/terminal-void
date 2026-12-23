import { checkGame, checkLook } from "@terminal-void/checker";
import { expect, it } from "vitest";
import { GAME } from ".";
import { LOOK } from "./look";

it("has no mistakes the checker can find", () => {
  expect([...checkGame(GAME), ...checkLook(GAME, LOOK)].filter((p) => p.level === "error")).toEqual([]);
});
