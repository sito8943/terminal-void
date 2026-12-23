import { afterEach, describe, expect, it, vi } from "vitest";
import { createRng } from "@terminal-void/engine";
import { createGame, step } from "../../engine";
import { CORRUPT_SAVE_KEY, SAVE_KEY } from "./constants";
import { SaveManager } from "./SaveManager";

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

const newGame = () => step(createGame(), { type: "newGame", name: "Ada", classKey: "warrior" }, createRng(1)).state;

afterEach(() => vi.restoreAllMocks());

describe("SaveManager", () => {
  it("reports an empty storage", () => {
    expect(new SaveManager(SAVE_KEY, fakeStorage()).load()).toEqual({ status: "empty" });
    expect(new SaveManager(SAVE_KEY, null).load()).toEqual({ status: "empty" });
  });

  it("loads what it saved", () => {
    const manager = new SaveManager(SAVE_KEY, fakeStorage());
    const state = newGame();
    expect(manager.save(state)).toBe(true);
    expect(manager.load()).toMatchObject({ status: "ok", state: { character: { name: "Ada" } } });
  });

  it("keeps a copy of a corrupt save that survives the next save", () => {
    const storage = fakeStorage({ [SAVE_KEY]: "{broken" });
    const manager = new SaveManager(SAVE_KEY, storage);
    expect(manager.load()).toEqual({ status: "corrupt", backedUp: true });
    manager.save(newGame());
    expect(manager.load().status).toBe("ok");
    expect(storage.getItem(CORRUPT_SAVE_KEY)).toBe("{broken");
  });

  it("says so when the corrupt save can't be copied", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const manager = new SaveManager(SAVE_KEY, fakeStorage({ [SAVE_KEY]: "{broken" }, { full: true }));
    expect(manager.load()).toEqual({ status: "corrupt", backedUp: false });
  });
});
