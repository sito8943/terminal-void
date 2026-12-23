import { WORDS } from "../lang";
import type { Change, Project, Result } from "./types";

async function answerOf<T>(response: Response): Promise<T> {
  const body = (await response.json()) as T & { error?: string };
  if (!response.ok) throw new Error(body.error ?? response.statusText);
  return body;
}

export const fetchProject = async (): Promise<Project> => answerOf(await fetch("api/project"));

/** The address of the running game. */
export const startGame = async (): Promise<string> => (await answerOf<{ url: string }>(await fetch("api/play", { method: "POST" }))).url;

export async function sendChange({ file, path, value, was }: Change): Promise<Result> {
  let response: Response;
  try {
    response = await fetch("api/edit", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ file, path, value, was }) });
  } catch {
    return { ok: false, conflict: false, error: WORDS.notRunning };
  }
  if (response.ok) return { ok: true };
  const { error, now } = (await response.json()) as { error: string; now?: unknown };
  return { ok: false, conflict: response.status === 409, error, now };
}

/** Calls back each time the game's files change. */
export function onFilesChanged(listener: () => void): () => void {
  const events = new EventSource("api/events");
  events.addEventListener("message", listener);
  return () => events.close();
}
