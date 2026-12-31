import { useEffect, useRef, useState } from "react";

/** How much a box of this size has to shrink to fit its place (never bigger than it is). */
export function useFit(width: number, height: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  useEffect(() => {
    const place = ref.current;
    if (!place) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setScale(Math.min(1, entry.contentRect.width / width, entry.contentRect.height / height));
    });
    observer.observe(place);
    return () => observer.disconnect();
  }, [width, height]);
  return { ref, scale };
}
