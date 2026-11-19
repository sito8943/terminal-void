import { formatMessage, type Locale } from "../../lang";
import type { DiceVisibility } from "../settings";
import { NARRATIVE_KEYS } from "../narrative";
import { TONE_TEXT } from "../tones";
import { parseMarked } from "./richText";
import type { RichLine } from "./types";
import type { HistoryLine } from "../../providers";

/** Text + Tailwind classes of a history line in the given locale. Echoes (player input) show instantly. */
export function renderLine(
  t: Locale,
  l: HistoryLine,
  show: DiceVisibility,
): RichLine & { className: string; instant?: boolean } {
  switch (l.type) {
    case "echo":
      return { text: l.text, spans: [], className: "mt-3 text-dim", instant: true };
    case "engine":
      const italic = NARRATIVE_KEYS.has(l.message.key) ? " italic" : "";
      return { ...parseMarked(formatMessage(t, l.message, show)), className: TONE_TEXT[l.message.tone] + italic };
    case "feedback": {
      const render = t.feedback[l.key] as (p: object) => string;
      return { text: render(l.params), spans: [], className: TONE_TEXT[l.tone] };
    }
  }
}
