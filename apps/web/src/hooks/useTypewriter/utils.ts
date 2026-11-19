import type { Cursor, TypewriterLine } from "./types";

/** 2 for an emoji/astral character (surrogate pair), so it never shows half of it; else 1. */
const charWidth = (text: string, at: number): number => {
  const code = text.charCodeAt(at);
  return code >= 0xd800 && code <= 0xdbff ? 2 : 1;
};

/** First line not fully revealed yet (the one under the cursor or the next one). */
const currentLine = (lines: TypewriterLine[], cursor: Cursor) => lines.find((l) => l.id >= cursor.id);

export function isDone(lines: TypewriterLine[], cursor: Cursor): boolean {
  const line = currentLine(lines, cursor);
  if (!line) return true;
  if (line.id > cursor.id) return false;
  return cursor.char >= line.text.length && !lines.some((l) => l.id > line.id);
}

/** Moves the cursor one character (instant lines in one go). */
export function advance(lines: TypewriterLine[], cursor: Cursor): Cursor {
  const line = currentLine(lines, cursor);
  if (!line) return cursor;
  if (line.id > cursor.id) return { id: line.id, char: line.instant ? line.text.length : 0 };
  if (line.instant || cursor.char >= line.text.length) {
    const next = lines.find((l) => l.id > line.id);
    if (!next) return { id: line.id, char: line.text.length };
    return { id: next.id, char: next.instant ? next.text.length : 0 };
  }
  return { id: line.id, char: cursor.char + charWidth(line.text, cursor.char) };
}

export function reveal(line: TypewriterLine, cursor: Cursor): string | null {
  if (line.id < cursor.id) return line.text;
  if (line.id > cursor.id) return null;
  return line.text.slice(0, cursor.char);
}

export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
}
