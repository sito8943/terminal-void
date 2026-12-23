// The studio's HTTP server. Only for this computer: it can write in the game's files.
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { PAGE_FILES } from "./constants.mjs";
import { EditError } from "./edits.mjs";

const here = dirname(fileURLToPath(import.meta.url));

/** A web page elsewhere must not reach the studio, also not by pointing its own domain at this computer. */
export function isLocal({ host, origin }, port) {
  const hosts = [`localhost:${port}`, `127.0.0.1:${port}`];
  return hosts.includes(host) && (origin === undefined || hosts.some((local) => origin === `http://${local}`));
}

/** Much more than any text of a game. */
const MAX_BODY = 1_000_000;

async function bodyOf(request) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > MAX_BODY) throw new EditError(413, "Too long");
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw new EditError(400, "Not JSON");
  }
}

/** `snapshot()`: what to show. `openGame()`: the address of the running game. `edit(change)`: writes it, or throws an EditError. */
export async function createStudioServer({ snapshot, openGame, edit, port }) {
  const listeners = new Set();
  const send = (response, status, type, body) => {
    response.writeHead(status, { "Content-Type": type, "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
    response.end(body);
  };
  const json = (response, status, value) => send(response, status, "application/json", JSON.stringify(value));

  const handle = async (request, response) => {
    if (!isLocal(request.headers, server.address().port)) return json(response, 403, { error: "Only from this computer" });
    const path = new URL(request.url, "http://localhost").pathname;
    if (request.method === "POST" && path === "/api/play") return json(response, 200, { url: await openGame() });
    if (request.method === "PUT" && path === "/api/edit") {
      edit(await bodyOf(request));
      return json(response, 200, {});
    }
    if (request.method !== "GET") return json(response, 405, { error: "The studio doesn't do that" });
    if (path === "/api/project") return json(response, 200, await snapshot());
    if (path === "/api/events") {
      response.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-store" });
      response.write(": listening\n\n");
      listeners.add(response);
      request.on("close", () => listeners.delete(response));
      return;
    }
    if (Object.hasOwn(PAGE_FILES, path)) {
      const [file, type] = PAGE_FILES[path];
      return send(response, 200, type, readFileSync(join(here, "page", file)));
    }
    return json(response, 404, { error: "Not found" });
  };
  const server = createServer((request, response) => {
    handle(request, response).catch((error) => json(response, error.status ?? 500, { error: error.message, ...error.more }));
  });

  await new Promise((done, fail) => {
    server.once("error", fail);
    server.listen(port, "127.0.0.1", done);
  });
  return {
    url: `http://127.0.0.1:${server.address().port}/`,
    /** Tells the open pages to ask again. */
    changed: () => listeners.forEach((response) => response.write("data: changed\n\n")),
    close: () =>
      new Promise((done) => {
        listeners.forEach((response) => response.end());
        server.close(done);
        server.closeAllConnections();
      }),
  };
}
