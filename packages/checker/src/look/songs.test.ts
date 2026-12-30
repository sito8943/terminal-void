import { describe, expect, it } from "vitest";
import { game, look } from "../test/helpers";
import { checkLook } from "./check";

const songsOf = (changes: Record<string, unknown>) => checkLook(game(), look(changes)).filter(({ where }) => where.startsWith("songs"));

describe("songs", () => {
  it("says nothing of a screen or a group with a song that is there", () => {
    expect(songsOf({ songs: { title: "theme", newHero: "theme" }, songFiles: { theme: "songs/theme.mp3" } })).toEqual([]);
    expect(songsOf({})).toEqual([]);
  });

  it("warns of an unknown screen, a missing file and a song nobody plays", () => {
    const found = songsOf({ songs: { titel: "theme", shop: "gone" }, songFiles: { theme: "songs/theme.mp3", spare: "songs/spare.mp3" } });
    expect(found.map(({ where }) => where)).toEqual(["songs.titel", "songs.shop", "songs/spare"]);
    expect(found[0]?.message).toContain("title");
  });

  it("has to be a table", () => {
    expect(songsOf({ songs: ["theme"] })).toHaveLength(1);
  });
});
