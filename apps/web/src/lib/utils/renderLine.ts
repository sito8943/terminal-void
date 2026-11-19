import { formatMessage, type Locale } from "../../lang";
import type { DiceVisibility } from "../settings";
import { TONE_TEXT } from "../tones";
import type { HistoryLine } from "../../providers";

/** Text + Tailwind classes of a history line in the given locale. Echoes (player input) show instantly. */
export function renderLine(
  t: Locale,
  l: HistoryLine,
  show: DiceVisibility,
): { text: string; className: string; instant?: boolean } {
  switch (l.type) {
    case "echo":
      return { text: l.text, className: "mt-3 text-dim", instant: true };
    case "engine":
      return { text: formatMessage(t, l.message, show), className: TONE_TEXT[l.message.tone] };
    case "feedback": {
      const render = t.feedback[l.key] as (p: object) => string;
      return { text: render(l.params), className: TONE_TEXT[l.tone] };
    }
  }
}
