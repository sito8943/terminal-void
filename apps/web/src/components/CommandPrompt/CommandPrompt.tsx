import { useState, type FormEvent } from "react";
import { t } from "../../lang";
import type { CommandPromptProps } from "./types";

export function CommandPrompt({ askName, onSubmit, inputRef }: CommandPromptProps) {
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
        placeholder={askName ? t.prompt.name : t.prompt.command}
        aria-label={askName ? t.prompt.nameLabel : t.prompt.commandLabel}
        autoFocus
        autoComplete="off"
        spellCheck={false}
        className="flex-1 border-0 border-b border-dashed border-dim bg-transparent py-1 font-mono text-fg outline-none"
      />
    </form>
  );
}
