import { TONE_TEXT } from "../../lib/tones";
import type { HistoryLogProps } from "./types";

export function HistoryLog({ lines }: HistoryLogProps) {
  return (
    <section aria-live="polite">
      {lines.map((l, i) => (
        <pre key={i} className={`mb-1 whitespace-pre-wrap font-mono ${l.echo ? "mt-3 text-dim" : TONE_TEXT[l.tone]}`}>
          {l.text}
        </pre>
      ))}
    </section>
  );
}
