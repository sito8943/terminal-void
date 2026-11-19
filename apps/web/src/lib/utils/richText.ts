import { DICE_END, DICE_START } from "../../lang/format";
import type { RichLine, Segment, Span } from "./types";

/** Strips dice markers: plain text (what the typewriter counts) + where the dice parts are. */
export function parseMarked(marked: string): RichLine {
  let text = "";
  let start = -1;
  const spans: Span[] = [];
  for (const ch of marked) {
    if (ch === DICE_START) start = text.length;
    else if (ch === DICE_END) {
      if (start >= 0 && text.length > start) spans.push({ start, end: text.length });
      start = -1;
    } else text += ch;
  }
  if (start >= 0 && text.length > start) spans.push({ start, end: text.length });
  return { text, spans };
}

/** Splits the first `length` characters (default: all) into plain and dice segments. */
export function segments(line: RichLine, length = line.text.length): Segment[] {
  const out: Segment[] = [];
  let pos = 0;
  for (const span of line.spans) {
    if (span.start >= length) break;
    if (span.start > pos) out.push({ text: line.text.slice(pos, span.start), dice: false });
    out.push({ text: line.text.slice(span.start, Math.min(span.end, length)), dice: true });
    pos = Math.min(span.end, length);
  }
  if (pos < length) out.push({ text: line.text.slice(pos, length), dice: false });
  return out;
}
