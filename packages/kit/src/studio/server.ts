// The studio's HTTP server. Only for this computer: it can write in the game's files.
import { existsSync, readFileSync, statSync } from "node:fs";
import { createServer, type IncomingHttpHeaders, type IncomingMessage, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { extname, resolve, sep } from "node:path";
import { PAGE_TYPES, PICTURE_TYPES, SONG_TYPES } from "./constants";
import { EditError } from "@terminal-void/project";
import type { StudioServer, StudioServerOptions } from "./types";

/**
 * Address → file and type of what the page is made of; only those files are served. Looked up on each request, not once:
 * when the page is built again while the studio runs, its new files have new names.
 */
export function pageFile(dir: string, path: string) {
  const file = resolve(dir, `.${path === "/" ? "/index.html" : path}`);
  const type = PAGE_TYPES[extname(file)];
  if (type === undefined || !file.startsWith(`${resolve(dir)}${sep}`) || !existsSync(file) || !statSync(file).isFile()) return undefined;
  return { file, type };
}

/** A web page elsewhere must not reach the studio, also not by pointing its own domain at this computer. */
export function isLocal({ host, origin }: Pick<IncomingHttpHeaders, "host" | "origin">, port: number) {
  const hosts = [`localhost:${port}`, `127.0.0.1:${port}`];
  return host !== undefined && hosts.includes(host) && (origin === undefined || hosts.some((local) => origin === `http://${local}`));
}

export const send = (response: ServerResponse, status: number, type: string, body: string | Buffer) => {
  response.writeHead(status, { "Content-Type": type, "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
  response.end(body);
};

export const json = (response: ServerResponse, status: number, value: unknown) => send(response, status, "application/json", JSON.stringify(value));

/** An address that isn't written well is nobody's. */
function decoded(path: string) {
  try {
    return decodeURIComponent(path);
  } catch {
    // Looked up as written, it matches no picture: the other files are tried.
    return path;
  }
}

export const isPart = (path: string) => extname(path) === "" && !["/api", "/pictures", "/songs"].some((own) => path === own || path.startsWith(`${own}/`));

/** Much more than any text of a game. */
const MAX_BODY = 1_000_000;
/** A big picture, still far from what a game needs. */
const MAX_PICTURE = 10_000_000;
/** A long song as an mp3. */
const MAX_SONG = 20_000_000;

/** A song, or the part of it the player asks for: Safari plays nothing without that. */
export function sendSong(response: ServerResponse, range: string | undefined, type: string, bytes: Buffer) {
  const [, from = "", to = ""] = /^bytes=(\d*)-(\d*)$/.exec(range ?? "") ?? [];
  if (from === "" && to === "") return send(response, 200, type, bytes);
  // "-500": the last 500 bytes.
  const start = from === "" ? Math.max(0, bytes.length - Number(to)) : Number(from);
  const end = from === "" || to === "" ? bytes.length - 1 : Math.min(Number(to), bytes.length - 1);
  if (start > end) {
    response.setHeader("Content-Range", `bytes */${bytes.length}`);
    return send(response, 416, type, "");
  }
  response.setHeader("Content-Range", `bytes ${start}-${end}/${bytes.length}`);
  return send(response, 206, type, bytes.subarray(start, end + 1));
}

async function bytesOf(request: IncomingMessage, max: number): Promise<Buffer> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > max) throw new EditError(413, "Too long");
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

export async function bodyOf(request: IncomingMessage): Promise<unknown> {
  const bytes = await bytesOf(request, MAX_BODY);
  try {
    return JSON.parse(bytes.toString("utf8"));
  } catch {
    throw new EditError(400, "Not JSON");
  }
}

/** `page`: the folder of the built page. `snapshot()`: what to show. `pictureAt(address)`: the file of a picture or a song of the game, if it has it. `openGame()`: the address of the running game. `edit(edits)`: writes them, or throws an EditError. `setPicture(kind, id, type, bytes)`: puts or (with `null`) takes away a picture. `setSong(id, type, bytes)`: puts a song. */
export async function createStudioServer({ page, snapshot, pictureAt, openGame, edit, setPicture, setSong, port }: StudioServerOptions): Promise<StudioServer> {
  const listeners = new Set<ServerResponse>();
  // It listens on a port, not on a socket file.
  const portOf = () => (server.address() as AddressInfo).port;

  const handle = async (request: IncomingMessage, response: ServerResponse) => {
    if (!isLocal(request.headers, portOf())) return json(response, 403, { error: "Only from this computer" });
    const url = new URL(request.url ?? "/", "http://localhost");
    const path = url.pathname;
    if (request.method === "POST" && path === "/api/play") return json(response, 200, { url: await openGame() });
    if (request.method === "PUT" && path === "/api/edit") {
      const body = await bodyOf(request);
      await edit(typeof body === "object" && body !== null && !Array.isArray(body) ? (body as Record<string, unknown>).edits : undefined);
      return json(response, 200, {});
    }
    if ((request.method === "PUT" || request.method === "DELETE") && path === "/api/picture") {
      const asked = (name: string) => url.searchParams.get(name) ?? "";
      await setPicture(asked("kind"), asked("id"), asked("type"), request.method === "PUT" ? await bytesOf(request, MAX_PICTURE) : null);
      return json(response, 200, {});
    }
    if (request.method === "PUT" && path === "/api/song") {
      const asked = (name: string) => url.searchParams.get(name) ?? "";
      await setSong(asked("id"), asked("type"), await bytesOf(request, MAX_SONG));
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
    const songType = picture && SONG_TYPES[extname(picture).toLowerCase()];
    if (picture && songType) return sendSong(response, request.headers.range, songType, readFileSync(picture));
    // An svg can hold scripts: they never run here.
    if (picture) {
      response.setHeader("Content-Security-Policy", "sandbox");
      return send(response, 200, PICTURE_TYPES[extname(picture).toLowerCase()] ?? "application/octet-stream", readFileSync(picture));
    }
    const found = pageFile(page, path);
    if (found) return send(response, 200, found.type, readFileSync(found.file));
    // The parts of the studio have their own addresses (/enemies/rat), and the page knows them.
    const index = pageFile(page, "/");
    if (index && isPart(path)) return send(response, 200, index.type, readFileSync(index.file));
    return json(response, 404, { error: "Not found" });
  };
  const server = createServer((request, response) => {
    handle(request, response).catch((error: unknown) => {
      const known = error instanceof EditError;
      json(response, known ? error.status : 500, { error: error instanceof Error ? error.message : String(error), ...(known && error.more) });
    });
  });

  await new Promise<void>((done, fail) => {
    server.once("error", fail);
    server.listen(port, "127.0.0.1", done);
  });
  return {
    url: `http://127.0.0.1:${portOf()}/`,
    /** Tells the open pages to ask again. */
    changed: () => listeners.forEach((response) => response.write("data: changed\n\n")),
    close: () =>
      new Promise<void>((done) => {
        listeners.forEach((response) => response.end());
        server.close(() => done());
        server.closeAllConnections();
      }),
  };
}
