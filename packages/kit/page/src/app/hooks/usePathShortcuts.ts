import { useEffect, useRef } from "react";
import { isWriting } from "@/shared/lib";

interface Shortcuts {
  back: () => void;
  forward: () => void;
  up: () => void;
  /** Cmd/Ctrl + P. */
  focusPath: () => void;
}

/** Something open on top (a dialog, a menu) has its own Escape. */
const isOnTop = (): boolean => document.querySelector('dialog[open], [role="dialog"], [aria-modal="true"], [role="menu"], [role="listbox"]') !== null;

/**
 * Alt + ← → ↑ move through the places, and Escape goes up too, out of a page (not while writing: there they are the text's), and
 * Cmd/Ctrl + P writes the address.
 */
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
      if (event.defaultPrevented || isWriting(event.target)) return;
      if (key === "Escape" && !altKey && !metaKey && !ctrlKey && !shiftKey && !isOnTop()) {
        current.current.up();
        return;
      }
      if (!altKey || metaKey || ctrlKey || shiftKey) return;
      const run = { ArrowLeft: current.current.back, ArrowRight: current.current.forward, ArrowUp: current.current.up }[key];
      if (!run) return;
      event.preventDefault();
      run();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
}
