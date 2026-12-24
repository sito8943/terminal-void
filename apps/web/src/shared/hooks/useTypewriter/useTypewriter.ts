import { useEffect, useState } from "react";
import { DEFAULT_SETTINGS, TEXT_SPEEDS } from "@/shared/lib/settings";
import { prefersReducedMotion } from "@/shared/lib/utils";
import type { Cursor, Typewriter, TypewriterLine } from "./types";
import { advance, isDone, reveal } from "./utils";

/** Reveals new lines character by character, like a slow terminal. Old lines stay as they are. `delay`: ms per letter, 0 for all at once. */
export function useTypewriter(lines: TypewriterLine[], delay: number = TEXT_SPEEDS[DEFAULT_SETTINGS.textSpeed]): Typewriter {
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
