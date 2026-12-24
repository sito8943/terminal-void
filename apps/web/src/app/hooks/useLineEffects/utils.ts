import type { Typewriter, TypewriterLine } from "@/shared/hooks/useTypewriter";

/** Id of the last history line whose text is all on screen, or -1. `lastId`: the newest one, lines with no text included. */
export function lastTypedId(lines: readonly TypewriterLine[], typewriter: Pick<Typewriter, "done" | "reveal">, lastId: number): number {
  if (typewriter.done) return lastId;
  return lines.filter((l) => typewriter.reveal(l)?.length === l.text.length).at(-1)?.id ?? -1;
}
