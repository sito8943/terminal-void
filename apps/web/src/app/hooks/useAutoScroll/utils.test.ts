import { describe, expect, it } from "vitest";
import { STICK_THRESHOLD_PX } from "./constants";
import { isNearBottom, nextStick } from "./utils";

describe("isNearBottom", () => {
  it("sticks at the end and within the threshold", () => {
    expect(isNearBottom({ scrollTop: 500, clientHeight: 300, scrollHeight: 800 })).toBe(true);
    expect(isNearBottom({ scrollTop: 500 - STICK_THRESHOLD_PX, clientHeight: 300, scrollHeight: 800 })).toBe(true);
  });

  it("lets go when the reader scrolled up", () => {
    expect(isNearBottom({ scrollTop: 100, clientHeight: 300, scrollHeight: 800 })).toBe(false);
  });

  it("content shorter than the box is always at the bottom", () => {
    expect(isNearBottom({ scrollTop: 0, clientHeight: 300, scrollHeight: 120 })).toBe(true);
  });
});

describe("nextStick", () => {
  const far = { scrollTop: 100, clientHeight: 300, scrollHeight: 2000 };

  it("lets go when the reader scrolls up", () => {
    expect(nextStick(true, far, 400)).toBe(false);
  });

  it("keeps following when the box shrank but nobody scrolled", () => {
    expect(nextStick(true, far, 100)).toBe(true);
  });

  it("resumes at the bottom", () => {
    expect(nextStick(false, { scrollTop: 1700, clientHeight: 300, scrollHeight: 2000 }, 1200)).toBe(true);
  });
});
