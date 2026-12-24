// The game opened last, so the next time it is one click away. Only a convenience: without storage, there is none.
const KEY = "terminal-void-studio:last";

export function readLast(): string | undefined {
  try {
    return localStorage.getItem(KEY) ?? undefined;
  } catch {
    // Storage is blocked: the maker picks the folder again.
    return undefined;
  }
}

export function keepLast(root: string) {
  try {
    localStorage.setItem(KEY, root);
  } catch {
    // Storage is blocked: nothing to remember it with.
  }
}
