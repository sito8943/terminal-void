import { useEffect, useRef } from "react";
import { isNearBottom } from "./utils";

/**
 * Returns a ref to an element kept in view whenever `deps` change — but only while the reader
 * is at the bottom. Scrolling up to re-read pauses it; scrolling back down resumes it.
 */
export function useAutoScroll<T extends HTMLElement>(deps: readonly unknown[]) {
  const ref = useRef<T>(null);
  const stick = useRef(true);

  useEffect(() => {
    const onScroll = () => {
      stick.current = isNearBottom();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (stick.current) ref.current?.scrollIntoView({ block: "end" });
  }, deps);

  return ref;
}
