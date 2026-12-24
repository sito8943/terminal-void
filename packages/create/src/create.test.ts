import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { STARTER_SOURCE } from "./constants";
import { createGame } from "./create";
import { checkId, checkName, nameFromId } from "./naming";
import type { CreateOptions } from "./types";

let root: string;
beforeEach(() => (root = mkdtempSync(join(tmpdir(), "create-"))));
afterEach(() => rmSync(root, { recursive: true, force: true }));

const read = (file: string) => readFileSync(join(root, "glass-hill", file), "utf8");
const make = (options?: Partial<CreateOptions>) => createGame({ target: join(root, "glass-hill"), id: "glass-hill", ...options });

describe("a new game", () => {
  it("has its own name", () => {
    make();
    expect(JSON.parse(read("package.json")).name).toBe("glass-hill");
    expect(JSON.parse(read("look.json"))).toMatchObject({ id: "glass-hill", name: "Glass Hill", shortName: "Glass Hill" });
    expect(Object.keys(JSON.parse(read("data/game.json"))).filter((key) => key.startsWith("renamed"))).toEqual([]);
    expect(JSON.parse(read("texts/en.json")).words.ui.titles.title).toBe("Welcome to Glass Hill");
    expect(JSON.parse(read("texts/es.json")).words.ui.titles.title).toBe("Te damos la bienvenida a Glass Hill");
    expect(read(".gitignore")).toContain("node_modules");
  });

  it("keeps the SRD attribution word for word", () => {
    make({ name: "Hill & Sea" });
    const { credits } = JSON.parse(readFileSync(join(STARTER_SOURCE, "look.json"), "utf8"));
    expect(credits.join()).toContain("System Reference Document");
    expect(JSON.parse(read("look.json")).credits).toEqual(credits);
  });

  it("holds only the game: no code, and no dependency on the repo's", () => {
    make();
    expect(readdirSync(join(root, "glass-hill"), { recursive: true, encoding: "utf8" }).filter((file) => /\.[mc]?[jt]sx?$/.test(file))).toEqual([]);
    const manifest = JSON.parse(read("package.json"));
    expect(Object.keys({ ...manifest.dependencies, ...manifest.devDependencies })).not.toContain("@terminal-void/game");
    expect(manifest.dependencies).toEqual({ "@terminal-void/kit": "0.0.0" });
  });

  it("tells pnpm and npm where the tarballs are", () => {
    for (const short of ["engine", "look", "loader", "checker", "web", "kit"]) writeFileSync(join(root, `terminal-void-${short}-0.0.0.tgz`), "");
    make({ tarballDir: root });
    const file = `file:${join(root, "terminal-void-web-0.0.0.tgz")}`;
    expect(JSON.parse(read("package.json")).devDependencies["@terminal-void/web"]).toBe(file);
    expect(read("pnpm-workspace.yaml")).toContain(`"@terminal-void/web": ${JSON.stringify(file)}`);
  });

  it("is not written over other files", () => {
    mkdirSync(join(root, "glass-hill"));
    writeFileSync(join(root, "glass-hill/notes.txt"), "mine");
    expect(() => make()).toThrow("not an empty folder");
    expect(read("notes.txt")).toBe("mine");
  });

  it("leaves nothing behind when a tarball is missing", () => {
    expect(() => make({ tarballDir: root })).toThrow("Pack the engine first");
    expect(existsSync(join(root, "glass-hill"))).toBe(false);
  });
});

it("takes only simple ids and names that fit in the code", () => {
  for (const id of ["Glass", "glass hill", "-hill", "hill-", "../x", ""]) expect(() => checkId(id)).toThrow();
  expect(nameFromId("glass-hill-2")).toBe("Glass Hill 2");
  expect(() => checkName('The "Hill"')).toThrow();
});
