import { useState, type FormEvent, type KeyboardEvent } from "react";
import { useLocale } from "../../providers";
import type { CommandPromptProps } from "./types";

export function CommandPrompt({ askName, onSubmit, onArrow, inputRef }: CommandPromptProps) {
  const { t } = useLocale();
  const [text, setText] = useState("");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit(text);
    setText("");
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (!onArrow || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
    e.preventDefault();
    onArrow(e.key === "ArrowUp" ? -1 : 1);
  };

  return (
    <form onSubmit={submit} className="flex items-center gap-2 text-accent">
      <span aria-hidden>{">"}</span>
      <input
        ref={inputRef}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={onKeyDown}
        placeholder={askName ? t.ui.prompt.name : t.ui.prompt.command}
        aria-label={askName ? t.ui.prompt.nameLabel : t.ui.prompt.commandLabel}
        autoFocus
        autoComplete="off"
        spellCheck={false}
        className="flex-1 border-0 border-b border-dashed border-dim bg-transparent py-1 font-mono text-fg outline-none"
      />
    </form>
  );
}
