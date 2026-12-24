import { RichText } from "@/shared/components/RichText";
import type { HistoryLogProps } from "./types";

export function HistoryLog({ lines, onClick }: HistoryLogProps) {
  return (
    <section aria-live="polite" onClick={onClick}>
      {lines.map((l) => (
        <pre key={l.id} className={`mb-1 min-h-[1lh] whitespace-pre-wrap font-mono ${l.className}`}>
          <RichText line={l.line} length={l.length} />
        </pre>
      ))}
    </section>
  );
}
