import { entryOf } from "@terminal-void/engine";
import { LOOK } from "@/shared/lib/game";
import type { AreaBackgroundProps } from "./types";

/** Picture of the current scenario, or of its area without one, behind the whole screen. Decoration only: hidden from screen readers. */
export function AreaBackground({ area, scenario }: AreaBackgroundProps) {
  const own = scenario === undefined ? undefined : entryOf(LOOK.pictures.scenarios ?? {}, scenario);
  const isOwn = own?.src !== undefined;
  const image = isOwn ? own : entryOf(LOOK.pictures.areas, area);
  if (!image) return null;
  const { src, focus } = image;
  // A new key per picture, so the fade-in plays again (and not when moving between scenarios with none).
  return (
    <img
      key={isOwn ? `scenario:${scenario}` : area}
      src={src}
      alt=""
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10 size-full object-cover motion-safe:animate-fade-in"
      style={{ objectPosition: focus }}
    />
  );
}
