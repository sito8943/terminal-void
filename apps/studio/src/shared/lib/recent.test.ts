import { beforeEach, expect, it } from "vitest";
import { forgetRecent, keepRecent, parentOf, readRecent } from "./recent";

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  globalThis.localStorage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
  } as Storage;
});

it("keeps the games newest first, each once, and forgets one", () => {
  keepRecent("/games/bell");
  keepRecent("/games/void");
  keepRecent("/games/bell");
  expect(readRecent()).toEqual(["/games/bell", "/games/void"]);
  forgetRecent("/games/bell");
  expect(readRecent()).toEqual(["/games/void"]);
});

it("keeps only the last six", () => {
  for (let i = 0; i < 8; i++) keepRecent(`/games/${i}`);
  expect(readRecent()).toEqual(["/games/7", "/games/6", "/games/5", "/games/4", "/games/3", "/games/2"]);
});

it("reads nothing from storage that holds something else", () => {
  store.set("terminal-void-studio:recent", '{"a":1}');
  expect(readRecent()).toEqual([]);
  store.set("terminal-void-studio:recent", "{");
  expect(readRecent()).toEqual([]);
});

it("knows the folder a game is in", () => {
  expect(parentOf("/Users/ana/games/bell")).toBe("/Users/ana/games");
  expect(parentOf("/Users/ana/games/bell/")).toBe("/Users/ana/games");
  expect(parentOf("/bell")).toBe("/");
  expect(parentOf("C:\\games\\bell")).toBe("C:\\games");
  expect(parentOf("C:\\bell")).toBe("C:\\");
});
