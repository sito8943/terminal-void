import { useEffect, useRef } from "react";

/** Returns a ref to an element that is scrolled into view whenever `deps` change. */
export function useAutoScroll<T extends HTMLElement>(deps: readonly unknown[]) {
  const ref = useRef<T>(null);
  useEffect(() => {
    ref.current?.scrollIntoView({ block: "end" });
  }, deps);
  return ref;
}
