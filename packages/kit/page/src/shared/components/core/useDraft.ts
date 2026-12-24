import { useState, type KeyboardEvent } from "react";
import type { Commit } from "./types";

interface DraftOptions<T> {
  /** What is stored, as text. */
  text: string;
  /** What the written text means. Undefined: it can't be read. */
  read: (text: string) => T | undefined;
  onCommit: Commit<T>;
}

/** A field that is stored when it is left or with Enter, and only if it can be read. Escape brings back what is stored. */
export function useDraft<T>({ text, read, onCommit }: DraftOptions<T>) {
  const [draft, setDraft] = useState<string>();
  const [isWrong, setIsWrong] = useState(false);

  const change = (next: string | undefined) => {
    setDraft(next);
    setIsWrong(false);
  };
  const commit = async () => {
    if (draft === undefined) return;
    if (draft.trim() === text) return change(undefined);
    const value = read(draft);
    if (value === undefined) return setIsWrong(true);
    if ((await onCommit(value)) === false) return;
    // Written on while it was being stored: that is a new change.
    setDraft((now) => (now === draft ? undefined : now));
  };

  return {
    isWrong,
    input: {
      value: draft ?? text,
      onChange: (event: { target: { value: string } }) => change(event.target.value),
      onBlur: () => void commit(),
      onKeyDown: (event: KeyboardEvent) => {
        if (draft === undefined || event.nativeEvent.isComposing) return;
        if (event.key === "Enter") {
          event.preventDefault();
          void commit();
        } else if (event.key === "Escape") {
          // Only the draft goes, not the dialog around it.
          event.stopPropagation();
          change(undefined);
        }
      },
    },
  };
}
