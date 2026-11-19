import { useMemo, useRef } from "react";
import { CommandPrompt, HistoryLog, ScreenPanel, type HistoryLogLine } from "../../components";
import { useAutoScroll, useTypewriter } from "../../hooks";
import { renderLine } from "../../lib/utils";
import { useGame, useLocale } from "../../providers";
import type { Option } from "../../views";

/**
 * History on top (typed out like a slow terminal), then the screen panel and the prompt.
 * The panel waits until the text is done; Enter or a click skips the typing.
 */
export function TerminalLayout() {
  const { view, history, choose, submit } = useGame();
  const { t } = useLocale();
  const inputRef = useRef<HTMLInputElement>(null);

  const rendered = useMemo(() => history.map((l) => ({ id: l.id, ...renderLine(t, l) })), [history, t]);
  const typewriter = useTypewriter(rendered);
  const bottomRef = useAutoScroll<HTMLDivElement>([history, view.title, typewriter.progress, typewriter.done]);

  const visible: HistoryLogLine[] = rendered.flatMap((l) => {
    const text = typewriter.reveal(l);
    return text === null ? [] : [{ id: l.id, text, className: l.className }];
  });

  const chooseAndRefocus = (option: Option) => {
    choose(option);
    inputRef.current?.focus();
  };

  // Enter while typing: skip the animation; a typed command still runs (fast players never wait).
  const submitOrSkip = (text: string) => {
    if (!typewriter.done) typewriter.skip();
    if (typewriter.done || text.trim()) submit(text);
  };

  return (
    <main className="mx-auto max-w-[80ch] p-4">
      <HistoryLog lines={visible} onClick={typewriter.done ? undefined : typewriter.skip} />
      {typewriter.done && <ScreenPanel view={view} onChoose={chooseAndRefocus} />}
      <CommandPrompt askName={view.prompt === "name"} onSubmit={submitOrSkip} inputRef={inputRef} />
      <div ref={bottomRef} />
    </main>
  );
}
