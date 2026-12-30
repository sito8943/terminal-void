import { WORDS } from "@/lang";
import type { Change, ReadProject, Result, StudioBackend } from "./types";

async function answerOf<T>(response: Response): Promise<T> {
  const body = (await response.json()) as T & { error?: string };
  if (!response.ok) throw new Error(body.error ?? response.statusText);
  return body;
}

const fetchProject = async (): Promise<ReadProject> => answerOf(await fetch("/api/project"));

/** The address of the running game. */
const startGame = async (): Promise<string> => (await answerOf<{ url: string }>(await fetch("/api/play", { method: "POST" }))).url;

async function sendChange({ edits }: Pick<Change, "edits">): Promise<Result> {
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

/** `.png` of `rat.PNG`, `""` without one. */
const typeOf = (name: string) => /\.[^./]+$/.exec(name)?.[0].toLowerCase() ?? "";

async function sendPicture(kind: string, id: string, file: File | null): Promise<Result> {
  const query = new URLSearchParams({ kind, id, type: file ? typeOf(file.name) : "" });
  let response: Response;
  try {
    response = await fetch(`/api/picture?${query}`, { method: file ? "PUT" : "DELETE", body: file });
  } catch {
    return { ok: false, conflict: false, error: WORDS.notRunning };
  }
  if (response.ok) return { ok: true };
  const { error } = (await response.json()) as { error: string };
  return { ok: false, conflict: false, error };
}

async function sendSong(id: string, file: File): Promise<Result> {
  const query = new URLSearchParams({ id, type: typeOf(file.name) });
  let response: Response;
  try {
    response = await fetch(`/api/song?${query}`, { method: "PUT", body: file });
  } catch {
    return { ok: false, conflict: false, error: WORDS.notRunning };
  }
  if (response.ok) return { ok: true };
  const { error } = (await response.json()) as { error: string };
  return { ok: false, conflict: false, error };
}

/** Calls back each time the game's files change. */
function onFilesChanged(listener: () => void): () => void {
  const events = new EventSource("/api/events");
  events.addEventListener("message", listener);
  return () => events.close();
}

/** The studio of `terminal-void studio`: its Node server, on this computer. */
export const httpBackend: StudioBackend = { readProject: fetchProject, applyEdits: sendChange, play: startGame, playsInTab: true, openLink: (url) => void window.open(url, "_blank", "noopener"), onFilesChanged, setPicture: sendPicture, setSong: sendSong };
