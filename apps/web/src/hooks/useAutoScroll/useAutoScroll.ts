import { useEffect, useRef } from "react";
import { nextStick } from "./utils";

/**
 * Returns a ref for a scrollable box that keeps following its end — on `deps` changes and whenever the box
 * or its content resizes (e.g. the panel below appears and shrinks it) — but only while the reader is at the
 * bottom. Scrolling up to re-read pauses it; scrolling back down resumes it.
 */
export function useAutoScroll<T extends HTMLElement>(deps: readonly unknown[]) {
  const ref = useRef<T>(null);
  const stick = useRef(true);

  useEffect(() => {
    const box = ref.current;
    if (!box) return;
    let lastTop = box.scrollTop;
    const follow = () => {
      if (stick.current) box.scrollTop = box.scrollHeight;
      lastTop = box.scrollTop;
    };
    const onScroll = () => {
      stick.current = nextStick(stick.current, box, lastTop);
      lastTop = box.scrollTop;
    };
    const resize = new ResizeObserver(follow);
    resize.observe(box);
    for (const child of box.children) resize.observe(child);
    box.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      resize.disconnect();
      box.removeEventListener("scroll", onScroll);
    };
  }, []);

  useEffect(() => {
    const box = ref.current;
    if (box && stick.current) box.scrollTop = box.scrollHeight;
  }, deps);

  return ref;
}
