import { useEffect, useRef } from "react";
import { useSound } from "../../providers";
import { prefersReducedMotion, type Typewriter } from "../useTypewriter";
import { TYPE_GAP_MS } from "./constants";

/** A soft key sound while a text types itself. */
export function useTypingSound({ done, progress }: Pick<Typewriter, "done" | "progress">): void {
  const { playSound } = useSound();
  const last = useRef(0);

  useEffect(() => {
    // Browsers keep the page silent, and complain, until the player taps or presses something.
    if (done || prefersReducedMotion() || navigator.userActivation?.hasBeenActive === false) return;
    const now = performance.now();
    if (now - last.current < TYPE_GAP_MS) return;
    last.current = now;
    playSound("type");
  }, [progress, done]); // each new letter
}
