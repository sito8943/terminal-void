import { request } from "node:http";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { EditError } from "./edits.mjs";
import { createStudioServer, isLocal } from "./server.mjs";

let studio;
const edits = [];
const edit = (change) => {
  if (change.was === "old") throw new EditError(409, "Changed", { now: "new" });
  edits.push(change);
};
beforeAll(async () => {
  studio = await createStudioServer({ port: 0, snapshot: async () => ({ name: "Glass Hill" }), openGame: async () => "http://localhost:1/", edit });
});
afterAll(() => studio.close());

const ask = (path, { method = "GET", headers = {}, body: sent } = {}) =>
  new Promise((done, fail) => {
    request(new URL(path, studio.url), { method, headers }, (response) => {
      let body = "";
      response.on("data", (chunk) => (body += chunk));
      response.on("end", () => done({ status: response.statusCode, body }));
    })
      .on("error", fail)
      .end(sent);
  });

describe("the studio's server", () => {
  it("listens only on this computer", () => {
    expect(studio.url).toMatch(/^http:\/\/127\.0\.0\.1:\d+\/$/);
  });

  it("serves the page and the game", async () => {
    expect((await ask("/")).body).toContain("Open the game");
    expect(JSON.parse((await ask("/api/project")).body)).toEqual({ name: "Glass Hill" });
    expect(JSON.parse((await ask("/api/play", { method: "POST" })).body)).toEqual({ url: "http://localhost:1/" });
  });

  it("passes on the changes, and says why one is not done", async () => {
    expect((await ask("/api/edit", { method: "PUT", body: '{"value":"é"}' })).status).toBe(200);
    expect(edits).toEqual([{ value: "é" }]);
    const refused = await ask("/api/edit", { method: "PUT", body: '{"was":"old"}' });
    expect([refused.status, JSON.parse(refused.body)]).toEqual([409, { error: "Changed", now: "new" }]);
    expect((await ask("/api/edit", { method: "PUT", body: "{" })).status).toBe(400);
  });

  it("serves nothing else", async () => {
    expect((await ask("/../server.mjs")).status).toBe(404);
    expect((await ask("/api/project", { method: "PUT" })).status).toBe(405);
  });

  it("serves every script the page asks for", async () => {
    const found = ["/studio.js"];
    for (const path of found) {
      const { status, body } = await ask(path);
      expect(status, path).toBe(200);
      for (const [, file] of body.matchAll(/from "\.(\/[a-z]+\.js)"/g)) if (!found.includes(file)) found.push(file);
    }
    expect(found.length).toBeGreaterThan(1);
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
