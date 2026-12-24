import { WORDS } from "@/lang";
import type { Change, Editing, Project, Result } from "./types";

async function answerOf<T>(response: Response): Promise<T> {
  const body = (await response.json()) as T & { error?: string };
  if (!response.ok) throw new Error(body.error ?? response.statusText);
  return body;
}

/** As the server tells it: which language to write in is a choice of the page. */
export type ReadProject = Omit<Project, "editing"> & { editing: Omit<Editing, "lang"> };

export const fetchProject = async (): Promise<ReadProject> => answerOf(await fetch("/api/project"));

/** The address of the running game. */
export const startGame = async (): Promise<string> => (await answerOf<{ url: string }>(await fetch("/api/play", { method: "POST" }))).url;

export async function sendChange({ edits }: Pick<Change, "edits">): Promise<Result> {
  let response: Response;
  try {
    response = await fetch("/api/edit", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ edits }) });
  } catch {
    // The studio shows `error` to the maker: nothing answered.
    return { ok: false, conflict: false, error: WORDS.notRunning };
  }
  if (response.ok) return { ok: true };
  const { error, now } = (await response.json()) as { error: string; now?: unknown };
  return { ok: false, conflict: response.status === 409, error, now };
}

/** Calls back each time the game's files change. */
export function onFilesChanged(listener: () => void): () => void {
  const events = new EventSource("/api/events");
  events.addEventListener("message", listener);
  return () => events.close();
}
