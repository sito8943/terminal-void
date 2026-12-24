import { useEffect, useRef } from "react";
import { useSound } from "@/shared/providers";

/** Plays a sound when the map comes on screen, and another when it goes away. */
export function useMapSound(open: boolean): void {
  const { playSound } = useSound();
  const wasOpen = useRef(open);

  useEffect(() => {
    if (open === wasOpen.current) return;
    wasOpen.current = open;
    playSound(open ? "mapOpen" : "mapClose");
  }, [open]);
}
