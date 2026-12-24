import { afterEach, describe, expect, it, vi } from "vitest";
import { createRng } from "@terminal-void/engine";
import { createGame, step } from "@/shared/lib/engine";
import { SAVE_KEY } from "./constants";
import { SaveManager } from "./SaveManager";
import { corruptKey, slotKey } from "./utils";

function fakeStorage(initial: Record<string, string> = {}, opts: { full?: boolean } = {}): Storage {
  const data = new Map(Object.entries(initial));
  return {
    get length() {
      return data.size;
    },
    clear: () => data.clear(),
    key: (i) => [...data.keys()][i] ?? null,
    getItem: (key) => data.get(key) ?? null,
    removeItem: (key) => void data.delete(key),
    setItem: (key, value) => {
      if (opts.full) throw new Error("QuotaExceededError");
      data.set(key, value);
    },
  };
}

const newGame = (name = "Ada") => step(createGame(), { type: "newGame", name, classKey: "warrior" }, createRng(1)).state;

afterEach(() => vi.restoreAllMocks());

const SLOTS = 3;

describe("SaveManager", () => {
  it("reports an empty storage", () => {
    const empty = { slot: 1, heroes: {}, corrupt: [] };
    expect(new SaveManager(SLOTS, fakeStorage()).load()).toEqual(empty);
    expect(new SaveManager(SLOTS, null).load()).toEqual(empty);
  });

  it("the only hero from before there were several is the first one", () => {
    const storage = fakeStorage();
    new SaveManager(SLOTS, storage).save(1, newGame());
    expect(storage.getItem(SAVE_KEY)).toContain("Ada");
    expect(new SaveManager(SLOTS, storage).load()).toMatchObject({ slot: 1, heroes: { 1: { character: { name: "Ada" } } } });
  });

  it("keeps each hero apart, and goes on with the last one played", () => {
    const manager = new SaveManager(SLOTS, fakeStorage());
    expect(manager.save(1, newGame())).toBe(true);
    expect(manager.save(3, newGame("Bob"))).toBe(true);
    manager.setCurrent(3);
    expect(manager.load()).toMatchObject({ slot: 3, heroes: { 1: { character: { name: "Ada" } }, 3: { character: { name: "Bob" } } } });
    expect(manager.remove(3)).toBe(true);
    const left = manager.load();
    expect(left.slot).toBe(1);
    expect(Object.keys(left.heroes)).toEqual(["1"]);
  });

  it("keeps a copy of a corrupt save that survives the next save, and the other heroes still load", () => {
    const storage = fakeStorage({ [slotKey(SAVE_KEY, 2)]: "{broken" });
    const manager = new SaveManager(SLOTS, storage);
    manager.save(1, newGame());
    expect(manager.load()).toMatchObject({ slot: 1, heroes: { 1: {} }, corrupt: [{ slot: 2, backedUp: true }] });
    manager.save(2, newGame("Bob"));
    expect(manager.load().corrupt).toEqual([]);
    expect(storage.getItem(corruptKey(SAVE_KEY, 2))).toBe("{broken");
  });

  it("says so when it can't write", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const manager = new SaveManager(SLOTS, fakeStorage({ [SAVE_KEY]: "{broken" }, { full: true }));
    expect(manager.load().corrupt).toEqual([{ slot: 1, backedUp: false }]);
    expect(manager.save(2, newGame())).toBe(false);
  });
});
