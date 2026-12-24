// The studio's HTTP server. Only for this computer: it can write in the game's files.
import { readdirSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, sep } from "node:path";
import { PAGE_TYPES, PICTURE_TYPES } from "./constants.mjs";
import { EditError } from "./edits.mjs";

/** Address → file and type of what the page is made of. Only these are served. */
const pageFiles = (dir) =>
  new Map(
    readdirSync(dir, { recursive: true })
      .filter((file) => Object.hasOwn(PAGE_TYPES, extname(file)))
      .map((file) => [file === "index.html" ? "/" : `/${file.split(sep).join("/")}`, { file: join(dir, file), type: PAGE_TYPES[extname(file)] }]),
  );

/** A web page elsewhere must not reach the studio, also not by pointing its own domain at this computer. */
export function isLocal({ host, origin }, port) {
  const hosts = [`localhost:${port}`, `127.0.0.1:${port}`];
  return hosts.includes(host) && (origin === undefined || hosts.some((local) => origin === `http://${local}`));
}

/** An address that isn't written well is nobody's. */
function decoded(path) {
  try {
    return decodeURIComponent(path);
  } catch {
    return path;
  }
}

const isPart = (path) => extname(path) === "" && !["/api", "/pictures"].some((own) => path === own || path.startsWith(`${own}/`));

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

/** `page`: the folder of the built page. `snapshot()`: what to show. `pictureAt(address)`: the file of a picture of the game, if it has it. `openGame()`: the address of the running game. `edit(edits)`: writes them, or throws an EditError. */
export async function createStudioServer({ page, snapshot, pictureAt, openGame, edit, port }) {
  const files = pageFiles(page);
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
      edit((await bodyOf(request))?.edits);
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
    const picture = pictureAt(decoded(path));
    // An svg can hold scripts: they never run here.
    if (picture) {
      response.setHeader("Content-Security-Policy", "sandbox");
      return send(response, 200, PICTURE_TYPES[extname(picture).toLowerCase()], readFileSync(picture));
    }
    const found = files.get(path);
    if (found) return send(response, 200, found.type, readFileSync(found.file));
    // The parts of the studio have their own addresses (/enemies/rat), and the page knows them.
    if (isPart(path)) return send(response, 200, files.get("/").type, readFileSync(files.get("/").file));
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
