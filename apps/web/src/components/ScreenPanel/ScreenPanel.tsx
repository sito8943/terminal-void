import { TONE_BORDER, TONE_TEXT } from "../../lib/tones";
import { parseMarked } from "../../lib/utils";
import { OptionList } from "../OptionList";
import { RichText } from "../RichText";
import type { ScreenPanelProps } from "./types";

export function ScreenPanel({ view, selected, onChoose, onHover }: ScreenPanelProps) {
  return (
    <section className={`my-4 border px-4 py-3 ${TONE_BORDER[view.tone]}`}>
      <h1 className={`mb-2 text-base font-bold ${TONE_TEXT[view.tone]}`}>{view.title}</h1>
      {view.lines.map((text, i) => (
        <pre key={i} className="mb-1 whitespace-pre-wrap font-mono">
          <RichText line={parseMarked(text)} />
        </pre>
      ))}
      <OptionList options={view.options} selected={selected} onChoose={onChoose} onHover={onHover} />
    </section>
  );
}
