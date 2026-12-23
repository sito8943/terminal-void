import { TONE_BORDER, TONE_TEXT } from "../../lib/tones";
import { OptionList } from "../OptionList";
import { RichText } from "../RichText";
import type { ScreenPanelProps } from "./types";

export function ScreenPanel({ view, lines, reveal, showOptions, onSkip, selected, onChoose, onHover }: ScreenPanelProps) {
  return (
    <section className={`my-2 max-h-[50dvh] overflow-y-auto border px-4 py-3 sm:my-4 short:py-2 pointer-coarse:mb-0 pointer-coarse:px-2 pointer-coarse:max-h-[58dvh] ${TONE_BORDER[view.tone]}`} onClick={onSkip}>
      <h1 className={`mb-2 text-base font-bold ${TONE_TEXT[view.tone]}`}>{view.title}</h1>
      {lines.map((line) => {
        const shown = reveal(line);
        return shown === null ? null : (
          <pre key={line.id} className="mb-1 whitespace-pre-wrap font-mono">
            <RichText line={line} length={shown.length} />
          </pre>
        );
      })}
      {showOptions && view.question && <p className="mt-2 font-mono text-dim">{view.question}</p>}
      {showOptions && <OptionList options={view.options} selected={selected} onChoose={onChoose} onHover={onHover} />}
    </section>
  );
}
