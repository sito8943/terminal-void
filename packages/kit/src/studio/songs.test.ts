import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it } from "vitest";
import { setSong } from "./songs";

let dir: string;
const songs = () => readdirSync(join(dir, "songs")).toSorted();
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "game-"));
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

it("writes a song, in place of the one of its id", async () => {
  mkdirSync(join(dir, "songs"));
  writeFileSync(join(dir, "songs/theme.ogg"), "old");
  writeFileSync(join(dir, "songs/inn.mp3"), "inn");
  await setSong(dir, "theme", ".MP3", Buffer.from("new"));
  expect(songs()).toEqual(["inn.mp3", "theme.mp3"]);
  expect(readFileSync(join(dir, "songs/theme.mp3"), "utf8")).toBe("new");
});

it("refuses what is not an id or a song", async () => {
  await expect(setSong(dir, "../theme", ".mp3", Buffer.from(""))).rejects.toMatchObject({ status: 400 });
  await expect(setSong(dir, "theme", ".exe", Buffer.from(""))).rejects.toMatchObject({ status: 415 });
});
