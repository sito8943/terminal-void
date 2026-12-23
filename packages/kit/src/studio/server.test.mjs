import { request } from "node:http";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createStudioServer, isLocal } from "./server.mjs";

let studio;
beforeAll(async () => {
  studio = await createStudioServer({ port: 0, snapshot: async () => ({ name: "Glass Hill" }), openGame: async () => "http://localhost:1/" });
});
afterAll(() => studio.close());

const ask = (path, { method = "GET", headers = {} } = {}) =>
  new Promise((done, fail) => {
    request(new URL(path, studio.url), { method, headers }, (response) => {
      let body = "";
      response.on("data", (chunk) => (body += chunk));
      response.on("end", () => done({ status: response.statusCode, body }));
    })
      .on("error", fail)
      .end();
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

  it("serves nothing else and changes nothing", async () => {
    expect((await ask("/../server.mjs")).status).toBe(404);
    expect((await ask("/api/project", { method: "PUT" })).status).toBe(405);
  });

  it("refuses other sites", async () => {
    expect((await ask("/api/project", { headers: { host: "evil.example" } })).status).toBe(403);
    expect((await ask("/api/play", { method: "POST", headers: { origin: "https://evil.example" } })).status).toBe(403);
  });
});

it("knows the names of this computer", () => {
  expect(isLocal({ host: "localhost:4400", origin: "http://127.0.0.1:4400" }, 4400)).toBe(true);
  expect(isLocal({ host: "localhost:4401" }, 4400)).toBe(false);
});
