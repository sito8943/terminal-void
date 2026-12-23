import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { STARTER_SOURCE } from "./constants.mjs";
import { createGame } from "./create.mjs";
import { checkId, checkName, nameFromId } from "./naming.mjs";

let root;
beforeEach(() => (root = mkdtempSync(join(tmpdir(), "create-"))));
afterEach(() => rmSync(root, { recursive: true, force: true }));

const read = (file) => readFileSync(join(root, "glass-hill", file), "utf8");
const make = (options) => createGame({ target: join(root, "glass-hill"), id: "glass-hill", ...options });

describe("a new game", () => {
  it("has its own name", () => {
    make();
    expect(JSON.parse(read("package.json")).name).toBe("glass-hill");
    expect(read("src/look/app.ts")).toContain('id: "glass-hill"');
    expect(read("src/look/app.ts")).toContain('name: "Glass Hill"');
    expect(read("src/look/app.ts")).toContain('shortName: "Glass Hill"');
    expect(read("src/look/texts/en/words.ts")).toContain('title: "Welcome to Glass Hill"');
    expect(read("src/look/texts/es/words.ts")).toContain('title: "Te damos la bienvenida a Glass Hill"');
    expect(read("src/game.ts")).toContain("export const GAME = MY_GAME;");
    expect(read(".gitignore")).toContain("node_modules");
  });

  it("keeps the SRD attribution word for word", () => {
    make({ name: "Hill & Sea" });
    const attribution = (code) => code.split("\n").find((line) => line.includes("System Reference Document"));
    expect(attribution(read("src/look/credits.ts"))).toBe(attribution(readFileSync(join(STARTER_SOURCE, "src/look/credits.ts"), "utf8")));
  });

  it("is on its own: no dependency on the repo's game, nor the tests of its map", () => {
    make();
    expect(existsSync(join(root, "glass-hill/src/world.test.ts"))).toBe(false);
    const manifest = JSON.parse(read("package.json"));
    expect(Object.keys({ ...manifest.dependencies, ...manifest.devDependencies })).not.toContain("@terminal-void/game");
    expect(manifest.dependencies["@terminal-void/engine"]).toBe("0.0.0");
  });

  it("tells pnpm and npm where the tarballs are", () => {
    for (const short of ["engine", "look", "checker", "web", "kit"]) writeFileSync(join(root, `terminal-void-${short}-0.0.0.tgz`), "");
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
