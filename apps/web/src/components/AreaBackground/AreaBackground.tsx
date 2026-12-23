import { AREA_IMAGES } from "./constants";
import type { AreaBackgroundProps } from "./types";

/** Picture of the current area behind the whole screen. Decoration only: hidden from screen readers. */
export function AreaBackground({ area }: AreaBackgroundProps) {
  const { src, focus } = AREA_IMAGES[area];
  // A new key per area, so the fade-in plays again.
  return (
    <img
      key={area}
      src={src}
      alt=""
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 -z-10 size-full object-cover motion-safe:animate-fade-in ${focus}`}
    />
  );
}
