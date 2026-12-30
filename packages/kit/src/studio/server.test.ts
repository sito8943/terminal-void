import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { request, type IncomingHttpHeaders } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { EditError } from "@terminal-void/project";
import { createStudioServer, isLocal } from "./server";
import type { StudioServer } from "./types";

let studio: StudioServer;
let page: string;
const edits: unknown[] = [];
const edit = (changes: unknown) => {
  const [change] = changes as { was?: unknown }[]; // Only what the tests send.
  if (change?.was === "old") throw new EditError(409, "Changed", { now: "new" });
  edits.push(change);
};
const pictures: unknown[] = [];
const setPicture = async (kind: string, id: string, type: string, bytes: Buffer | null) => {
  if (kind !== "enemies") throw new EditError(400, "No such kind");
  pictures.push([kind, id, type, bytes?.toString("utf8") ?? null]);
};
const songs: unknown[] = [];
const setSong = async (id: string, type: string, bytes: Buffer) => void songs.push([id, type, bytes.toString("utf8")]);
beforeAll(async () => {
  page = mkdtempSync(join(tmpdir(), "page-"));
  mkdirSync(join(page, "assets"));
  writeFileSync(join(page, "index.html"), "<p>The studio</p>");
  writeFileSync(join(page, "assets/page.js"), "run();");
  writeFileSync(join(page, "notes.txt"), "Not for the page");
  writeFileSync(join(page, "a bat.svg"), "<svg/>");
  writeFileSync(join(page, "theme.mp3"), "0123456789");
  const files: Record<string, string> = { "/pictures/enemies/a bat.svg": "a bat.svg", "/songs/theme.mp3": "theme.mp3" };
  const pictureAt = (address: string) => (files[address] ? join(page, files[address]) : undefined);
  studio = await createStudioServer({ page, port: 0, snapshot: async () => ({ name: "Glass Hill" }), pictureAt, openGame: async () => "http://localhost:1/", edit, setPicture, setSong });
});
afterAll(async () => {
  await studio.close();
  rmSync(page, { recursive: true, force: true });
});

type Reply = { status: number; headers: IncomingHttpHeaders; body: string };

const ask = (path: string, { method = "GET", headers = {}, body: sent }: { method?: string; headers?: Record<string, string>; body?: string } = {}) =>
  new Promise<Reply>((done, fail) => {
    request(new URL(path, studio.url), { method, headers }, (response) => {
      let body = "";
      response.on("data", (chunk) => (body += chunk));
      response.on("end", () => done({ status: response.statusCode ?? 0, headers: response.headers, body }));
    })
      .on("error", fail)
      .end(sent);
  });

describe("the studio's server", () => {
  it("listens only on this computer", () => {
    expect(studio.url).toMatch(/^http:\/\/127\.0\.0\.1:\d+\/$/);
  });

  it("serves the page and the game", async () => {
    expect((await ask("/")).body).toContain("The studio");
    // A part of the studio opened by its address.
    expect((await ask("/enemies/rat")).body).toContain("The studio");
    for (const nobody of ["/api/nothing", "/pictures", "/nothing.js"]) expect((await ask(nobody)).status).toBe(404);
    expect(JSON.parse((await ask("/api/project")).body)).toEqual({ name: "Glass Hill" });
    expect(JSON.parse((await ask("/api/play", { method: "POST" })).body)).toEqual({ url: "http://localhost:1/" });
  });

  it("passes on the changes, and says why one is not done", async () => {
    expect((await ask("/api/edit", { method: "PUT", body: '{"edits":[{"value":"é"}]}' })).status).toBe(200);
    expect(edits).toEqual([{ value: "é" }]);
    const refused = await ask("/api/edit", { method: "PUT", body: '{"edits":[{"was":"old"}]}' });
    expect([refused.status, JSON.parse(refused.body)]).toEqual([409, { error: "Changed", now: "new" }]);
    expect((await ask("/api/edit", { method: "PUT", body: "{" })).status).toBe(400);
  });

  it("serves the pictures of the game, and runs nothing in them", async () => {
    const { body, headers } = await ask("/pictures/enemies/a%20bat.svg");
    expect([body, headers["content-type"], headers["content-security-policy"]]).toEqual(["<svg/>", "image/svg+xml", "sandbox"]);
    expect((await ask("/pictures/enemies/rat.svg")).status).toBe(404);
    expect((await ask("/pictures/%")).status).toBe(404);
  });

  it("puts and takes away the pictures of the game", async () => {
    expect((await ask("/api/picture?kind=enemies&id=rat&type=.png", { method: "PUT", body: "png" })).status).toBe(200);
    expect((await ask("/api/picture?kind=enemies&id=rat", { method: "DELETE" })).status).toBe(200);
    expect(pictures).toEqual([
      ["enemies", "rat", ".png", "png"],
      ["enemies", "rat", "", null],
    ]);
    expect((await ask("/api/picture?kind=sounds&id=rat&type=.png", { method: "PUT", body: "png" })).status).toBe(400);
    expect((await ask("/api/picture?kind=enemies&id=rat&type=.png", { method: "PUT", headers: { origin: "https://evil.example" }, body: "png" })).status).toBe(403);
  });

  it("puts a song, and plays it whole or in parts", async () => {
    expect((await ask("/api/song?id=theme&type=.mp3", { method: "PUT", body: "mp3" })).status).toBe(200);
    expect(songs).toEqual([["theme", ".mp3", "mp3"]]);
    const whole = await ask("/songs/theme.mp3");
    expect([whole.status, whole.headers["content-type"], whole.body]).toEqual([200, "audio/mpeg", "0123456789"]);
    const part = await ask("/songs/theme.mp3", { headers: { range: "bytes=2-4" } });
    expect([part.status, part.headers["content-range"], part.body]).toEqual([206, "bytes 2-4/10", "234"]);
    expect((await ask("/songs/theme.mp3", { headers: { range: "bytes=-3" } })).body).toBe("789");
    expect((await ask("/songs/theme.mp3", { headers: { range: "bytes=20-" } })).status).toBe(416);
  });

  it("serves nothing else", async () => {
    expect((await ask("/../server.ts")).status).toBe(404);
    expect((await ask("/api/project", { method: "PUT" })).status).toBe(405);
  });

  it("serves the files of the page, and only the kinds a page has", async () => {
    expect((await ask("/assets/page.js")).body).toBe("run();");
    expect((await ask("/notes.txt")).status).toBe(404);
  });

  it("serves the files of a page built again while it runs", async () => {
    writeFileSync(join(page, "assets", "page-2.js"), "again();");
    expect((await ask("/assets/page-2.js")).body).toBe("again();");
  });

  it("refuses other sites", async () => {
    expect((await ask("/api/project", { headers: { host: "evil.example" } })).status).toBe(403);
    expect((await ask("/api/edit", { method: "PUT", headers: { origin: "https://evil.example" }, body: "{}" })).status).toBe(403);
    expect((await ask("/api/play", { method: "POST", headers: { origin: "https://evil.example" } })).status).toBe(403);
  });
});

it("knows the names of this computer", () => {
  expect(isLocal({ host: "localhost:4400", origin: "http://127.0.0.1:4400" }, 4400)).toBe(true);
  expect(isLocal({ host: "localhost:4401" }, 4400)).toBe(false);
});
