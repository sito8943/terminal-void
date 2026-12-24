import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { nodeFolder } from "@terminal-void/web/tooling";
import { isEmptyFolder, startNewGameServer, type NewGameServer } from "./newGame";

let server: NewGameServer | undefined;
afterEach(async () => {
  await server?.close();
  server = undefined;
});

/** An empty folder called `name`, and a page with its index. */
function folders(name: string) {
  const root = mkdtempSync(join(tmpdir(), "new-game-"));
  const dir = join(root, name);
  const page = join(root, "page");
  mkdirSync(dir);
  mkdirSync(page);
  writeFileSync(join(page, "index.html"), "<div id=root></div>");
  return { root, dir, page };
}

const post = (url: string, body: unknown) => fetch(new URL("api/create", url), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

describe("the studio on an empty folder", () => {
  it("sees an empty folder, hidden files aside", () => {
    const { root, dir } = folders("glass");
    expect(isEmptyFolder(dir)).toBe(true);
    writeFileSync(join(dir, ".DS_Store"), "");
    expect(isEmptyFolder(dir)).toBe(true);
    writeFileSync(join(dir, "notes.txt"), "");
    expect(isEmptyFolder(dir)).toBe(false);
    rmSync(root, { recursive: true });
  });

  it("suggests the folder's name, refuses a bad id and writes the game", async () => {
    const { root, dir, page } = folders("Glass Hill");
    server = await startNewGameServer({ page, folder: nodeFolder(dir), dir, port: 0 });
    expect(await (await fetch(new URL("api/new", server.url))).json()).toEqual({ name: "Glass Hill", id: "glass-hill" });
    expect((await fetch(new URL("api/project", server.url))).status).toBe(503);
    expect((await fetch(new URL("areas", server.url))).status).toBe(200);
    const bad = await post(server.url, { id: "Glass Hill", name: "Glass Hill" });
    expect(bad.status).toBe(400);
    expect(Object.keys(((await bad.json()) as { problems: object }).problems)).toEqual(["id"]);
    expect((await post(server.url, { id: "glass-hill", name: "Glass Hill" })).status).toBe(200);
    await server.created;
    expect(isEmptyFolder(dir)).toBe(false);
    expect((await post(server.url, { id: "glass-hill", name: "Glass Hill" })).status).toBe(409);
    rmSync(root, { recursive: true });
  });
});
