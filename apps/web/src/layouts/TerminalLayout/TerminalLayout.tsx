import { useMemo, useRef } from "react";
import { CommandPrompt, HistoryLog, ScreenPanel, type HistoryLogLine } from "../../components";
import { useAutoScroll, useOptionCursor, useTypewriter } from "../../hooks";
import { renderLine } from "../../lib/utils";
import { useGame, useLocale, useSettings } from "../../providers";
import type { Option } from "../../views";
import { hasFinePointer } from "./utils";

/**
 * History on top (typed out like a slow terminal), then the screen panel and the prompt.
 * Keyboard: ↑/↓ move the highlight, Enter picks it (or runs what was typed).
 * The panel waits until the text is done; any Enter, arrow or click skips the typing.
 */
export function TerminalLayout() {
  const { view, history, choose, submit } = useGame();
  const { t } = useLocale();
  const { settings } = useSettings();
  const inputRef = useRef<HTMLInputElement>(null);

  // Lines that are only a hidden roll render as "" and are skipped.
  const rendered = useMemo(
    () => history.map((l) => ({ id: l.id, ...renderLine(t, l, settings.dice) })).filter((l) => l.text.length > 0),
    [history, t, settings.dice],
  );
  const typewriter = useTypewriter(rendered);
  const cursor = useOptionCursor(view.options.length, `${view.title}|${view.options.map((o) => o.label).join("|")}`);
  const bottomRef = useAutoScroll<HTMLDivElement>([history, view.title, typewriter.progress, typewriter.done]);

  const visible: HistoryLogLine[] = rendered.flatMap((l) => {
    const text = typewriter.reveal(l);
    return text === null ? [] : [{ id: l.id, line: l, length: text.length, className: l.className }];
  });

  const chooseAndRefocus = (option: Option) => {
    choose(option);
    inputRef.current?.focus();
  };

  const onSubmit = (text: string) => {
    if (!typewriter.done) {
      typewriter.skip();
      if (text.trim()) submit(text); // fast players never wait
      return;
    }
    const highlighted = view.options[cursor.index];
    if (!text.trim() && !view.prompt && highlighted) chooseAndRefocus(highlighted);
    else submit(text);
  };

  const onArrow = (delta: -1 | 1) => (typewriter.done ? cursor.move(delta) : typewriter.skip());

  // Clicking anywhere keeps the keyboard working (focus back to the prompt), unless text is being selected.
  // Mouse only: on touch screens it would keep popping up the on-screen keyboard.
  const refocus = () => {
    if (hasFinePointer() && !window.getSelection()?.toString()) inputRef.current?.focus();
  };

  return (
    <main className="mx-auto min-h-dvh max-w-[80ch] p-4" onClick={refocus}>
      <HistoryLog lines={visible} onClick={typewriter.done ? undefined : typewriter.skip} />
      {typewriter.done && (
        <ScreenPanel view={view} selected={cursor.index} onChoose={chooseAndRefocus} onHover={cursor.select} />
      )}
      <CommandPrompt askName={view.prompt === "name"} onSubmit={onSubmit} onArrow={onArrow} inputRef={inputRef} />
      <div ref={bottomRef} />
    </main>
  );
}
