import { useEffect, useRef } from "react";
import { isWriting } from "./usePathShortcuts";

/**
 * Cmd/Ctrl + Z takes back the last saved change; Cmd/Ctrl + Shift + Z (or Ctrl + Y) does it again. Not while writing: there they are the
 * text's own.
 */
export function useHistoryShortcuts(undo: () => void, redo: () => void): void {
  // The listener is added once and reads what is current.
  const current = useRef({ undo, redo });
  useEffect(() => {
    current.current = { undo, redo };
  });

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const { altKey, metaKey, ctrlKey, shiftKey } = event;
      const key = event.key.toLowerCase();
      if (!(metaKey || ctrlKey) || altKey || event.defaultPrevented || isWriting(event.target)) return;
      const isRedo = (key === "z" && shiftKey) || (key === "y" && ctrlKey && !shiftKey);
      if (key === "z" && !shiftKey) current.current.undo();
      else if (isRedo) current.current.redo();
      else return;
      event.preventDefault();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
}
