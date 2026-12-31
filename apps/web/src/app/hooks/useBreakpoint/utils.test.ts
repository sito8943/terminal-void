import { afterEach, describe, expect, it, vi } from "vitest";
import { currentBreakpoint } from "./utils";

/** A window of that width, that only answers `min-width` queries. */
const widthOf = (width: number) =>
  vi.stubGlobal("window", { matchMedia: (query: string) => ({ matches: width >= Number(/\d+/.exec(query)?.[0]) }) });

describe("currentBreakpoint", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("is the widest one the window reaches", () => {
    for (const [width, breakpoint] of [[375, "phone"], [639, "phone"], [640, "tablet"], [1023, "tablet"], [1024, "desktop"]] as const) {
      widthOf(width);
      expect(currentBreakpoint()).toBe(breakpoint);
    }
  });

  it("is phone without a window", () => {
    expect(currentBreakpoint()).toBe("phone");
  });
});
