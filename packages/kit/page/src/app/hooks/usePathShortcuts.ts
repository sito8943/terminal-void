import { useEffect, useRef } from "react";

interface Shortcuts {
  back: () => void;
  forward: () => void;
  up: () => void;
  /** Cmd/Ctrl + P. */
  focusPath: () => void;
}

/** Whether a key goes to what is being written. */
export const isWriting = (target: EventTarget | null): boolean => target instanceof HTMLElement && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));

/** Alt + ← → ↑ move through the places (not while writing: there they are the text's), and Cmd/Ctrl + P writes the address. */
export function usePathShortcuts(shortcuts: Shortcuts): void {
  // The listener is added once and reads what is current.
  const current = useRef(shortcuts);
  useEffect(() => {
    current.current = shortcuts;
  });

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const { key, altKey, metaKey, ctrlKey, shiftKey } = event;
      if ((metaKey || ctrlKey) && !altKey && !shiftKey && key.toLowerCase() === "p") {
        // The browser's print dialog is not wanted here, wherever the focus is.
        event.preventDefault();
        current.current.focusPath();
        return;
      }
      if (!altKey || metaKey || ctrlKey || shiftKey || event.defaultPrevented || isWriting(event.target)) return;
      const run = { ArrowLeft: current.current.back, ArrowRight: current.current.forward, ArrowUp: current.current.up }[key];
      if (!run) return;
      event.preventDefault();
      run();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
}
