import type { NewGameAnswer, NewGameInput } from "./types";

const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms));

/** With the Node studio on an empty folder: the folder's name and suggested id; with a game there, nothing. */
export async function newGameOverHttp(): Promise<{ name: string } | undefined> {
  try {
    const response = await fetch("/api/new");
    return response.ok ? ((await response.json()) as { name: string }) : undefined;
  } catch {
    return undefined;
  }
}

/** Asks the Node studio to write the game, then waits for the studio on it and opens it. */
export async function createOverHttp(game: NewGameInput): Promise<NewGameAnswer> {
  let response: Response;
  try {
    response = await fetch("/api/create", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(game) });
  } catch (error) {
    return { ok: false, error: (error as Error).message };
  }
  if (!response.ok) {
    const { error, problems } = (await response.json()) as { error?: string; problems?: { id?: string; name?: string } };
    return { ok: false, error: error ?? response.statusText, problems };
  }
  // The studio starts on the new game at this same address.
  for (let tries = 0; tries < 60; tries += 1) {
    await sleep(500);
    try {
      if ((await fetch("/api/project")).ok) break;
    } catch {
      // Between the two servers, nothing answers for a moment.
    }
  }
  location.reload();
  return { ok: true };
}
