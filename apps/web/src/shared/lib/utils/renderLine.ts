import { formatMessage, type Locale } from "@/lang";
import type { DiceVisibility } from "@/shared/lib/settings";
import { NARRATIVE_KEYS } from "@/shared/lib/narrative";
import { TIP_CLASS, TONE_TEXT } from "@/shared/lib/tones";
import { parseMarked } from "./richText";
import type { RichLine } from "./types";
import type { HistoryEntry } from "@/shared/lib/session";

/** Text + Tailwind classes of a history line in the given locale. Echoes (player input) show instantly. */
export function renderLine(
  t: Locale,
  l: HistoryEntry,
  show: DiceVisibility,
): RichLine & { className: string; instant?: boolean } {
  switch (l.type) {
    case "echo":
      return { text: l.text, spans: [], className: "mt-3 text-dim", instant: true };
    case "engine":
      const italic = NARRATIVE_KEYS.has(l.message.key) ? " italic" : "";
      return { ...parseMarked(formatMessage(t, l.message, show)), className: TONE_TEXT[l.message.tone] + italic };
    case "feedback": {
      // A tip stands apart from the story, and is there at once: nothing waits for it to be typed.
      if (l.key === "tip") return { text: t.feedback.tip(l.params), spans: [], className: TIP_CLASS, instant: true };
      const render = t.feedback[l.key] as (p: object) => string;
      return { text: render(l.params), spans: [], className: TONE_TEXT[l.tone] };
    }
  }
}
