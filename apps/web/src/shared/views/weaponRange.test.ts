import { dice, flat } from "@terminal-void/engine";
import { expect, it } from "vitest";
import { diceWithRange } from "./utils";

it("shows the range of what is rolled; a flat value needs none", () => {
  expect([dice(1, 8), dice(1, 4, 1), dice(2, 6, -1), flat(4)].map(diceWithRange)).toEqual(["1d8 (1–8)", "1d4+1 (2–5)", "2d6-1 (1–11)", "4"]);
});
