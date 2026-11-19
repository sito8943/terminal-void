import { useRef } from "react";
import { CommandPrompt, HistoryLog, ScreenPanel } from "../../components";
import { useAutoScroll } from "../../hooks";
import { useGame } from "../../providers";
import type { Option } from "../../views";

/** History on top, current screen panel, command prompt at the bottom. */
export function TerminalLayout() {
  const { view, history, choose, submit } = useGame();
  const inputRef = useRef<HTMLInputElement>(null);
  const bottomRef = useAutoScroll<HTMLDivElement>([history, view.title]);

  const chooseAndRefocus = (option: Option) => {
    choose(option);
    inputRef.current?.focus();
  };

  return (
    <main className="mx-auto max-w-[80ch] p-4">
      <HistoryLog lines={history} />
      <ScreenPanel view={view} onChoose={chooseAndRefocus} />
      <CommandPrompt askName={view.prompt === "name"} onSubmit={submit} inputRef={inputRef} />
      <div ref={bottomRef} />
    </main>
  );
}
