import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it } from "vitest";
import { setPicture } from "./pictures";

let dir: string;
const enemies = () => readdirSync(join(dir, "pictures/enemies")).toSorted();
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "game-"));
  mkdirSync(join(dir, "pictures/enemies"), { recursive: true });
  writeFileSync(join(dir, "pictures/enemies/rat.png"), "old");
  writeFileSync(join(dir, "pictures/enemies/bat.webp"), "bat");
  writeFileSync(join(dir, "pictures/enemies/rat.txt"), "notes");
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

it("puts a picture in place of the one it had, also of another type", async () => {
  await setPicture(dir, "enemies", "rat", ".WEBP", Buffer.from("new"));
  expect(enemies()).toEqual(["bat.webp", "rat.txt", "rat.webp"]);
  expect(readFileSync(join(dir, "pictures/enemies/rat.webp"), "utf8")).toBe("new");
});

it("makes the folder of its kind when there is none", async () => {
  await setPicture(dir, "classes", "mage", ".png", Buffer.from("m"));
  expect(readdirSync(join(dir, "pictures/classes"))).toEqual(["mage.png"]);
});

it("takes a picture away, and only that one", async () => {
  await setPicture(dir, "enemies", "rat", "", null);
  expect(enemies()).toEqual(["bat.webp", "rat.txt"]);
});

it("refuses what is not a kind, an id or a picture", async () => {
  await expect(setPicture(dir, "sounds", "rat", ".png", Buffer.from(""))).rejects.toMatchObject({ status: 400 });
  await expect(setPicture(dir, "enemies", "../rat", ".png", Buffer.from(""))).rejects.toMatchObject({ status: 400 });
  await expect(setPicture(dir, "enemies", "rat", ".exe", Buffer.from(""))).rejects.toMatchObject({ status: 415 });
  expect(enemies()).toEqual(["bat.webp", "rat.png", "rat.txt"]);
});
