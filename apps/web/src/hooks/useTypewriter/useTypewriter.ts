import { useEffect, useState } from "react";
import { CHAR_DELAY_MS } from "./constants";
import type { Cursor, Typewriter, TypewriterLine } from "./types";
import { advance, isDone, prefersReducedMotion, reveal } from "./utils";

/** Reveals new lines character by character, like a slow terminal. Old lines stay as they are. */
export function useTypewriter(lines: TypewriterLine[], delay: number = CHAR_DELAY_MS): Typewriter {
  const [cursor, setCursor] = useState<Cursor>(() => ({ id: lines[0]?.id ?? 0, char: 0 }));
  const done = isDone(lines, cursor);

  const skip = () => {
    const last = lines.at(-1);
    if (last) setCursor({ id: last.id, char: last.text.length });
  };

  useEffect(() => {
    if (done) return;
    if (delay <= 0 || prefersReducedMotion()) {
      const last = lines.at(-1);
      if (last) setCursor({ id: last.id, char: last.text.length });
      return;
    }
    const timer = setTimeout(() => setCursor((c) => advance(lines, c)), delay);
    return () => clearTimeout(timer);
  }, [cursor, lines, done, delay]);

  return {
    reveal: (line) => reveal(line, cursor),
    done,
    skip,
    progress: cursor.id * 100_000 + cursor.char,
  };
}
