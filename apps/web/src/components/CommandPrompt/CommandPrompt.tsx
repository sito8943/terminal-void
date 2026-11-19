import { useState, type FormEvent } from "react";
import { useLocale } from "../../providers";
import type { CommandPromptProps } from "./types";

export function CommandPrompt({ askName, onSubmit, inputRef }: CommandPromptProps) {
  const { t } = useLocale();
  const [text, setText] = useState("");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit(text);
    setText("");
  };

  return (
    <form onSubmit={submit} className="flex items-center gap-2 text-accent">
      <span aria-hidden>{">"}</span>
      <input
        ref={inputRef}
        value={text}
        onChange={(e) => setText(e.target.value)}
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
