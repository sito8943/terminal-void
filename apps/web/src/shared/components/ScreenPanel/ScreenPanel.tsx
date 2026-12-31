import { useRef } from "react";
import { TONE_BORDER, TONE_TEXT } from "@/shared/lib/tones";
import { OptionList } from "@/shared/components/OptionList";
import { RichText } from "@/shared/components/RichText";
import type { ScreenPanelProps } from "./types";

export function ScreenPanel({ view, lines, reveal, showOptions, onSkip, hidden, selected, onChoose, onHover }: ScreenPanelProps) {
  // An option without a picture (Back) keeps the last one of this screen: the picture going would move the text and the options.
  const last = useRef<{ title: string; src: string }>(undefined);
  const own = view.options[selected]?.portrait;
  if (own) last.current = { title: view.title, src: own };
  const highlighted = own ?? (last.current?.title === view.title ? last.current.src : undefined);
  const portrait = highlighted ?? view.portrait;
  const speaker = view.speech?.portrait;
  return (
    <>
      {/* Who is speaking stands on the box, resting on its top edge. */}
      {speaker && <img key={speaker} src={speaker} alt="" className="mx-auto -mb-2 size-24 shrink-0 object-contain motion-safe:animate-fade-in sm:-mb-4 sm:size-40 short:size-20" />}
      {/* `key`: text to read starts at the top, wherever the screen before was scrolled. */}
      <section key={view.fromTop ? view.title : undefined} className={`my-2 max-h-[50dvh] overflow-y-auto border px-4 py-3 sm:my-4 short:py-2 pointer-coarse:mb-0 pointer-coarse:px-2 pointer-coarse:max-h-[58dvh] ${TONE_BORDER[view.tone]}`} onClick={onSkip}>
        {portrait && (
          // `key`: each one fades in. The text and the options go around it.
          <img key={portrait} src={portrait} alt="" className={`float-right ml-4 size-24 object-contain motion-safe:animate-fade-in sm:size-40 ${highlighted ? "pointer-coarse:hidden" : ""}`} />
        )}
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
        {showOptions && <OptionList follow={!view.fromTop} options={view.options} hidden={hidden} selected={selected} onChoose={onChoose} onHover={onHover} />}
      </section>
    </>
  );
}
