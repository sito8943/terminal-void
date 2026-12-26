// The games opened last, newest first, so the next time each is one click away. Only a convenience: without storage, there are none.
const KEY = "terminal-void-studio:recent";
const MAX = 6;

const isList = (value: unknown): value is string[] => Array.isArray(value) && value.every((item) => typeof item === "string");

export function readRecent(): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return isList(value) ? value.slice(0, MAX) : [];
  } catch {
    // Storage is blocked or holds something else: the maker picks the folder again.
    return [];
  }
}

function keep(list: string[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // Storage is blocked: nothing to remember them with.
  }
}

/** First in the list, once. */
export const keepRecent = (root: string) => keep([root, ...readRecent().filter((one) => one !== root)].slice(0, MAX));

/** For a folder that is no longer a game. */
export const forgetRecent = (root: string) => keep(readRecent().filter((one) => one !== root));

/** `/games/bell` → `/games`; `C:\games\bell` → `C:\games`. A root stays itself. */
export function parentOf(path: string): string {
  const trimmed = path.replace(/[\\/]+$/, "");
  const at = Math.max(trimmed.lastIndexOf("/"), trimmed.lastIndexOf("\\"));
  if (at < 0) return path;
  if (at === 0) return trimmed[0] ?? path;
  // `C:\bell`: the drive keeps its separator.
  return /^[A-Za-z]:$/.test(trimmed.slice(0, at)) ? trimmed.slice(0, at + 1) : trimmed.slice(0, at);
}

/** The game this window has open: a reload opens it again, at the same place. Gone with the window. */
const OPEN_KEY = "terminal-void-studio:open";

export function readOpen(): string | undefined {
  try {
    return sessionStorage.getItem(OPEN_KEY) ?? undefined;
  } catch {
    // Storage is blocked: a reload shows the start.
    return undefined;
  }
}

export function keepOpen(root: string | undefined) {
  try {
    if (root === undefined) sessionStorage.removeItem(OPEN_KEY);
    else sessionStorage.setItem(OPEN_KEY, root);
  } catch {
    // Storage is blocked: a reload shows the start.
  }
}
