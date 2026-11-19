import { formatMessage, type Locale } from "../../lang";
import { TONE_TEXT } from "../../lib/tones";
import type { HistoryLine } from "../../providers";

/** Text + Tailwind classes of a history line in the given locale. */
export function renderLine(t: Locale, l: HistoryLine): { text: string; className: string } {
  switch (l.type) {
    case "echo":
      return { text: l.text, className: "mt-3 text-dim" };
    case "engine":
      return { text: formatMessage(t, l.message), className: TONE_TEXT[l.message.tone] };
    case "feedback": {
      const render = t.feedback[l.key] as (p: object) => string;
      return { text: render(l.params), className: TONE_TEXT[l.tone] };
    }
  }
}
