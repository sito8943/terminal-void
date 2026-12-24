import { describe, expect, it } from "vitest";
import { casterLevel } from "./challenge";

describe("casterLevel", () => {
  it("is the challenge rating its XP reaches, and 1 below CR 1", () => {
    expect([0, 25, 100, 199, 200, 449, 450, 1800, 155000, 999999].map((xpReward) => casterLevel({ xpReward }))).toEqual([1, 1, 1, 1, 1, 1, 2, 5, 30, 30]);
  });
});
