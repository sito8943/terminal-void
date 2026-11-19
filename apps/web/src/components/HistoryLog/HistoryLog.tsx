import { useLocale } from "../../providers";
import type { HistoryLogProps } from "./types";
import { renderLine } from "./utils";

export function HistoryLog({ lines }: HistoryLogProps) {
  const { t } = useLocale();
  return (
    <section aria-live="polite">
      {lines.map((l, i) => {
        const { text, className } = renderLine(t, l);
        return (
          <pre key={i} className={`mb-1 whitespace-pre-wrap font-mono ${className}`}>
            {text}
          </pre>
        );
      })}
    </section>
  );
}
