import { useEffect, useRef, useState } from "react";
import type { Size } from "./types";

/** How much a box of this size has to shrink to fit its place (never bigger than it is), and the size of the place. */
export function useFit(width: number, height: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState<Size>({ width: 0, height: 0 });
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setPlace({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return { ref, place, scale: Math.min(1, place.width / width, place.height / height) };
}
