import { describe, expect, it, vi } from "vitest";

const look = vi.hoisted(() => ({
  pictures: { areas: { bay: { src: "/bay.svg", focus: "50% 50%" } }, scenarios: {}, screens: { shop: { src: "/shop.svg", focus: "50% 50%" }, log: { src: "/log.svg", focus: "50% 50%" }, newHero: { src: "/hero.svg", focus: "50% 50%" }, race: { src: "/race.svg", focus: "50% 50%" } } },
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

  it("the steps of a new hero share one picture, and a step's own wins", () => {
    expect(chosenBackground({ screen: "name", place, fighting: false })?.key).toBe("screen:newHero");
    expect(chosenBackground({ screen: "class", place, fighting: false })?.key).toBe("screen:newHero");
    expect(chosenBackground({ screen: "race", place, fighting: false })?.key).toBe("screen:race");
  });

  it("the shared picture is not used by screens outside its group", () => {
    expect(chosenBackground({ screen: "heroes", place, fighting: false })?.key).toBe("bay");
  });

  it("a fight shows the place's, black or not", () => {
    expect(chosenBackground({ screen: "shop", place, fighting: true })?.key).toBe("bay");
  });

  it("without the list nothing is black", () => {
    look.blackScreens = undefined;
    expect(chosenBackground({ screen: "shop", place, fighting: false })?.key).toBe("screen:shop");
  });
});
