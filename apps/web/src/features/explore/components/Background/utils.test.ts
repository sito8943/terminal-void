import { describe, expect, it, vi } from "vitest";

const look = vi.hoisted(() => ({
  pictures: { areas: { bay: { src: "/bay.svg", focus: "50% 50%" } }, scenarios: {}, screens: { shop: { src: "/shop.svg", focus: "50% 50%" }, log: { src: "/log.svg", focus: "50% 50%" } } },
  blackScreens: ["shop"] as string[] | undefined,
}));
vi.mock("@/shared/lib/game", () => ({ LOOK: look }));

import { chosenBackground } from "./utils";

const place = { area: "bay", scenario: "none" };

describe("chosenBackground", () => {
  it("a black screen shows no picture, neither its own nor the place's", () => {
    expect(chosenBackground({ screen: "shop", place, fighting: false })).toBeUndefined();
  });

  it("the other screens keep theirs", () => {
    expect(chosenBackground({ screen: "log", place, fighting: false })?.key).toBe("screen:log");
  });

  it("a fight shows the place's, black or not", () => {
    expect(chosenBackground({ screen: "shop", place, fighting: true })?.key).toBe("bay");
  });

  it("without the list nothing is black", () => {
    look.blackScreens = undefined;
    expect(chosenBackground({ screen: "shop", place, fighting: false })?.key).toBe("screen:shop");
  });
});
