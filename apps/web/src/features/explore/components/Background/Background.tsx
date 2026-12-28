import type { BackgroundProps } from "./types";
import { chosenBackground } from "./utils";

/** Picture of the screen, or of the current place (scenario, else area), behind the whole screen. Decoration only: hidden from screen readers. */
export function Background(props: BackgroundProps) {
  const chosen = chosenBackground(props);
  if (!chosen) return null;
  const { src, focus } = chosen.picture;
  // A new key per picture, so the fade-in plays again (and not when moving between screens that share one).
  return (
    <img
      key={chosen.key}
      src={src}
      alt=""
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10 size-full object-cover motion-safe:animate-fade-in"
      style={{ objectPosition: focus }}
    />
  );
}
