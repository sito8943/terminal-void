import { describe, expect, it } from "vitest";
import { wrapIndex } from "./utils";

describe("wrapIndex", () => {
  it("moves and wraps around both ends", () => {
    expect(wrapIndex(0, 1, 3)).toBe(1);
    expect(wrapIndex(2, 1, 3)).toBe(0);
    expect(wrapIndex(0, -1, 3)).toBe(2);
  });

  it("returns -1 with no options", () => {
    expect(wrapIndex(0, 1, 0)).toBe(-1);
  });
});
