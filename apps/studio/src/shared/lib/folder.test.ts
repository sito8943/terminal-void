import { applyEdits } from "@terminal-void/project";
import { beforeEach, expect, it, vi } from "vitest";
import { asError, tauriFolder } from "./folder";

// The disk, as the plugin shows it: by absolute path, the text and its version.
const disk = new Map<string, { content: string; version: number }>();
const notFound = (path: string) => ({ code: "not_found", message: `${path} was not found`, path });

vi.mock("@sito/plugin-workspace", () => ({
  listWorkspaceFiles: async (root: string) => {
    const files = [...disk.keys()].filter((path) => path.startsWith(`${root}/`)).map((path) => path.slice(root.length + 1));
    if (files.length === 0) throw notFound(root);
    return { root, files: files.toSorted(), truncated: false };
  },
  readTextFile: async (path: string) => {
    const file = disk.get(path);
    if (!file) throw notFound(path);
    return { path, content: file.content, version: String(file.version) };
  },
  writeTextFile: async (path: string, content: string, expectedVersion: string) => {
    const file = disk.get(path);
    if (!file) throw notFound(path);
    if (String(file.version) !== expectedVersion) throw { code: "version_conflict", message: "It changed on disk", path };
    disk.set(path, { content, version: file.version + 1 });
    return { path, content, version: String(file.version + 1) };
  },
  createFile: async (path: string) => {
    if (disk.has(path)) throw { code: "already_exists", message: "It is there", path };
    disk.set(path, { content: "", version: 0 });
  },
}));

beforeEach(() => {
  disk.clear();
  disk.set("/games/bell/look.json", { content: '{ "id": "bell", "autoSave": true }\n', version: 1 });
  disk.set("/games/bell/data/items.json", { content: "{}\n", version: 1 });
  disk.set("/games/bell/pictures/items/rum.webp", { content: "", version: 1 });
});

const folder = () => tauriFolder("/games/bell");

it("lists a folder's files from the game's folder, and none for a missing one", async () => {
  expect(await folder().files("data")).toEqual(["data/items.json"]);
  expect(await folder().files("texts")).toEqual([]);
});

it("reads a file, and nothing for a missing one", async () => {
  expect(await folder().read("look.json")).toContain('"bell"');
  expect(await folder().read("studio.json")).toBeUndefined();
});

it("writes through the studio's edits, and makes studio.json when it isn't there", async () => {
  const game = folder();
  await applyEdits(game, [
    { file: "look.json", path: ["autoSave"], value: false, was: true },
    { file: "studio.json", path: ["map"], value: { hall: [0, 0] }, was: null },
  ]);
  expect(disk.get("/games/bell/look.json")?.content).toBe('{ "id": "bell", "autoSave": false }\n');
  expect(JSON.parse(disk.get("/games/bell/studio.json")?.content ?? "")).toEqual({ map: { hall: [0, 0] } });
});

it("writes nothing over a change made on disk since it was read", async () => {
  const game = folder();
  await game.read("look.json");
  disk.set("/games/bell/look.json", { content: "{}\n", version: 2 });
  await expect(game.write("look.json", "{ }\n")).rejects.toThrow("It changed on disk");
  expect(disk.get("/games/bell/look.json")?.content).toBe("{}\n");
});

it("never leaves the game's folder", async () => {
  await expect(folder().read("../secret.json")).rejects.toThrow("not in the game's folder");
  await expect(folder().write("/etc/hosts", "")).rejects.toThrow("not in the game's folder");
});

it("tells the plugin's errors by their message", () => {
  expect(asError({ code: "io", message: "Disk full" }).message).toBe("Disk full");
  expect(asError(new Error("Plain")).message).toBe("Plain");
});
