import { useEffect, useRef } from "react";
import { isWriting } from "./usePathShortcuts";

/** Cmd/Ctrl + Z takes back the last saved change. Not while writing: there it is the text's own. */
export function useUndoShortcut(undo: () => void): void {
  // The listener is added once and reads what is current.
  const current = useRef(undo);
  useEffect(() => {
    current.current = undo;
  });

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const { key, altKey, metaKey, ctrlKey, shiftKey } = event;
      if (!(metaKey || ctrlKey) || altKey || shiftKey || key.toLowerCase() !== "z" || event.defaultPrevented || isWriting(event.target)) return;
      event.preventDefault();
      current.current();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
}
