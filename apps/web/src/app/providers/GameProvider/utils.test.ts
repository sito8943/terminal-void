import { describe, expect, it } from "vitest";
import { echo } from "@/shared/lib/session";
import { HISTORY_LIMIT } from "./constants";
import { SCREENS } from "@/shared/lib/screens";
import { appendHistory, firstScreen, loadFeedback } from "./utils";

describe("appendHistory", () => {
  it("gives increasing ids that survive trimming", () => {
    let h = appendHistory([], [echo("a"), echo("b")]);
    expect(h.map((l) => l.id)).toEqual([0, 1]);
    for (let i = 0; i < HISTORY_LIMIT; i++) h = appendHistory(h, [echo(String(i))]);
    expect(h).toHaveLength(HISTORY_LIMIT);
    expect(h.at(-1)?.id).toBe(HISTORY_LIMIT + 1);
  });
});

describe("loadFeedback", () => {
  it("says nothing without a save, and warns about a corrupt one", () => {
    expect(loadFeedback({ slot: 1, heroes: {}, corrupt: [] })).toEqual([]);
    expect(loadFeedback({ slot: 1, heroes: {}, corrupt: [{ slot: 1, backedUp: true }] })).toEqual([
      { type: "feedback", key: "corruptSave", params: { backedUp: true }, tone: "error" },
    ]);
  });
});

it("asks for the text speed only to new players whose text is typed", () => {
  expect(firstScreen(true, { reducedMotion: false })).toBe(SCREENS.textSpeed);
  expect(firstScreen(true, { reducedMotion: true })).toBe(SCREENS.autoSave);
  expect(firstScreen(true, { reducedMotion: true }, false)).toBe(SCREENS.title);
  expect(firstScreen(false, { reducedMotion: false })).toBe(SCREENS.title);
});
