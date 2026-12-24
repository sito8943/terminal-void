import { useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { hasFinePointer } from "@/shared/lib/utils";
import { useLocale } from "@/shared/providers";
import type { CommandPromptProps } from "./types";

/** Where commands are typed. On touch screens it only shows to ask for a name: there, everything else is a button. */
export function CommandPrompt({ askName, onSubmit, onArrow, onSideArrow, inputRef }: CommandPromptProps) {
  const { t } = useLocale();
  const [text, setText] = useState("");
  const ownRef = useRef<HTMLInputElement>(null);
  const field = inputRef ?? ownRef;

  // Layout effect: phones only open the keyboard while the tap that led here is being handled.
  useLayoutEffect(() => {
    if (askName) field.current?.focus();
  }, [askName, field]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit(text);
    setText("");
    // Closes the on-screen keyboard, so the answer can be read.
    if (!hasFinePointer()) field.current?.blur();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    // Browsers ignore Enter in a form whose button is disabled, and an empty prompt still picks the highlighted option.
    if (e.key === "Enter" && !e.nativeEvent.isComposing) {
      e.preventDefault();
      e.currentTarget.form?.requestSubmit();
      return;
    }
    if (onSideArrow && !text && (e.key === "ArrowLeft" || e.key === "ArrowRight")) return onSideArrow(e.key === "ArrowLeft" ? -1 : 1);
    if (!onArrow || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
    e.preventDefault();
    onArrow(e.key === "ArrowUp" ? -1 : 1);
  };

  return (
    <form onSubmit={submit} className={`flex items-center gap-2 text-accent ${askName ? "" : "pointer-coarse:hidden"}`}>
      <span aria-hidden>{">"}</span>
      <input
        ref={field}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={onKeyDown}
        placeholder={askName ? t.ui.prompt.name : t.ui.prompt.command}
        aria-label={askName ? t.ui.prompt.nameLabel : t.ui.prompt.commandLabel}
        autoFocus={hasFinePointer()}
        enterKeyHint="send"
        autoComplete="off"
        spellCheck={false}
        className="min-w-0 flex-1 border-0 border-b border-dashed border-dim bg-transparent py-1 font-mono text-fg outline-none pointer-coarse:min-h-11"
      />
      <button
        type="submit"
        disabled={!text.trim()}
        className="cursor-pointer border border-accent px-3 py-1 font-mono text-accent hover:bg-accent/15 active:bg-accent/25 disabled:cursor-default disabled:border-dim disabled:bg-transparent disabled:text-dim pointer-coarse:min-h-11"
      >
        {t.ui.prompt.send}
      </button>
    </form>
  );
}
