import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { chooseGame, DEFAULT_GAME, GAME_FILES, projectGame } from "./index.mjs";

const folders = [];
const project = (files) => {
  const dir = mkdtempSync(join(tmpdir(), "a-game-"));
  folders.push(dir);
  for (const file of files) {
    if (file === "public") mkdirSync(join(dir, file));
    else {
      mkdirSync(join(dir, file, ".."), { recursive: true });
      writeFileSync(join(dir, file), "");
    }
  }
  return dir;
};

afterEach(() => {
  vi.unstubAllEnvs();
  for (const dir of folders.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe("a game in its own project", () => {
  it("keeps everything it writes in its own folder", () => {
    const dir = project(GAME_FILES);
    expect(projectGame(dir)).toMatchObject({
      external: true,
      outDir: join(dir, "dist"),
      cacheDir: join(dir, ".cache/vite"),
      playFile: join(dir, ".play/game.json"),
      publicDir: join(dir, "public"),
    });
    expect(projectGame(dir).alias.map((a) => a.replacement)).toEqual([join(dir, "src/index.ts"), join(dir, "src/look/index.ts")]);
  });

  it("says what a folder is missing", () => {
    const dir = project(["src/index.ts", "src/look/index.ts"]);
    expect(() => projectGame(dir)).toThrow("src/look/app.ts, public");
  });

  it("is chosen by GAME_DIR, unless a game is named", () => {
    const dir = project(GAME_FILES);
    vi.stubEnv("GAME_DIR", dir);
    expect(chooseGame().dir).toBe(dir);
    expect(chooseGame(DEFAULT_GAME).external).toBe(false);
  });
});

it("builds Terminal Void where it is published from", () => {
  vi.stubEnv("GAME_DIR", "");
  vi.stubEnv("GAME", "");
  expect(chooseGame()).toMatchObject({ id: "terminal-void", outDir: "dist", alias: [], external: false });
});
