import { useEffect, useRef } from "react";
import { isNearBottom } from "./utils";

/**
 * Returns a ref for a scrollable box that keeps following its end whenever `deps` change — but only while
 * the reader is at the bottom. Scrolling up to re-read pauses it; scrolling back down resumes it.
 */
export function useAutoScroll<T extends HTMLElement>(deps: readonly unknown[]) {
  const ref = useRef<T>(null);
  const stick = useRef(true);

  useEffect(() => {
    const box = ref.current;
    if (!box) return;
    const onScroll = () => {
      stick.current = isNearBottom(box);
    };
    box.addEventListener("scroll", onScroll, { passive: true });
    return () => box.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const box = ref.current;
    if (box && stick.current) box.scrollTop = box.scrollHeight;
  }, deps);

  return ref;
}
