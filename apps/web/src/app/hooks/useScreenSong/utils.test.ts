import { describe, expect, it } from "vitest";
import { songFor } from "./utils";

const look = { songs: { title: "theme", newHero: "creation", race: "elves", log: "gone" }, songFiles: { theme: "/theme.mp3", creation: "/creation.mp3", elves: "/elves.ogg" } };

describe("songFor", () => {
  it("is the screen's own song", () => expect(songFor("title", look)).toBe("/theme.mp3"));

  it("the steps of a new hero share one, and a step's own wins", () => {
    expect(songFor("name", look)).toBe("/creation.mp3");
    expect(songFor("class", look)).toBe("/creation.mp3");
    expect(songFor("race", look)).toBe("/elves.ogg");
  });

  it("is none for a screen with no song, a missing file or a game without songs", () => {
    expect(songFor("shop", look)).toBeUndefined();
    expect(songFor("heroes", look)).toBeUndefined();
    expect(songFor("log", look)).toBeUndefined();
    expect(songFor("title", {})).toBeUndefined();
  });
});
