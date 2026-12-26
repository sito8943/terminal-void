// The studio on an empty folder: only the page that makes a new game there. Once it is written, the usual studio takes over.
import { readdirSync, readFileSync } from "node:fs";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { basename } from "node:path";
import { EditError, idOf, newGameProblems, writeNewGame, type GameFolder } from "@terminal-void/project";
import { bodyOf, isLocal, isPart, json, pageFile, send } from "./server";

/** Nothing in it but hidden files (.git, .DS_Store): a game can be made there. */
export const isEmptyFolder = (dir: string): boolean => readdirSync(dir).every((name) => name.startsWith("."));

export interface NewGameServer {
  url: string;
  /** Done when the game is written. */
  created: Promise<void>;
  close: () => Promise<void>;
}

/** `page`: the folder of the built page; `folder`: where the game goes; `dir`: that folder on disk, for its name and to see it is still empty. */
export async function startNewGameServer({ page, folder, dir, port }: { page: string; folder: GameFolder; dir: string; port: number }): Promise<NewGameServer> {
  const { promise: created, resolve: made } = Promise.withResolvers<void>();
  const portOf = () => (server.address() as AddressInfo).port;
  const name = basename(dir);

  const handle = async (request: IncomingMessage, response: ServerResponse) => {
    if (!isLocal(request.headers, portOf())) return json(response, 403, { error: "Only from this computer" });
    const path = new URL(request.url ?? "/", "http://localhost").pathname;
    if (request.method === "POST" && path === "/api/create") {
      const body = await bodyOf(request);
      const asked = typeof body === "object" && body !== null ? (body as Record<string, unknown>) : {};
      const game = { id: String(asked.id ?? ""), name: String(asked.name ?? ""), prefab: asked.prefab === true };
      const problems = newGameProblems(game);
      if (Object.keys(problems).length > 0) throw new EditError(400, Object.values(problems).join(" "), { problems });
      if (!isEmptyFolder(dir)) throw new EditError(409, "The folder is not empty any more.");
      await writeNewGame(folder, game);
      json(response, 200, {});
      made();
      return;
    }
    if (request.method !== "GET") return json(response, 405, { error: "The studio doesn't do that" });
    if (path === "/api/new") return json(response, 200, { name, id: idOf(name) });
    // No game yet: the page asks for this one until the studio is there.
    if (path === "/api/project") return json(response, 503, { error: "The game is being made" });
    const found = pageFile(page, path);
    if (found) return send(response, 200, found.type, readFileSync(found.file));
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
    created,
    close: () =>
      new Promise<void>((done) => {
        server.close(() => done());
        server.closeAllConnections();
      }),
  };
}
