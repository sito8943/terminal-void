import { describe, expect, it } from "vitest";
import { asWebp, fitWithin } from "./pictures";

describe("fitWithin", () => {
  it("shrinks the longest side to the most the game shows", () => {
    expect(fitWithin(1024, 1024, 512)).toEqual({ width: 512, height: 512 });
    expect(fitWithin(2688, 1512, 1344)).toEqual({ width: 1344, height: 756 });
    expect(fitWithin(300, 900, 320)).toEqual({ width: 107, height: 320 });
  });

  it("never makes a picture bigger", () => {
    expect(fitWithin(229, 272, 512)).toEqual({ width: 229, height: 272 });
  });
});

describe("asWebp", () => {
  it("gives the name a webp type", () => {
    expect(asWebp("rat.PNG")).toBe("rat.webp");
    expect(asWebp("my.wolf.jpeg")).toBe("my.wolf.webp");
    expect(asWebp("bear")).toBe("bear.webp");
  });
});
