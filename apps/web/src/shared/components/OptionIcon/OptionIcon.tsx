import type { OptionIcon as Icon } from "@terminal-void/look";
import { drawingOf, pathOf, pictureOf, SVG_ADDRESS } from "@/shared/lib/icons";

/** An option's icon: the game's picture of it (an svg in the color of the text around it), or else a drawing in that color. */
export function OptionIcon({ icon, className }: { icon: Icon; className: string }) {
  const picture = pictureOf(icon);
  if (picture && SVG_ADDRESS.test(picture)) {
    const mask = `url(${JSON.stringify(picture)}) center / contain no-repeat`;
    return <span aria-hidden style={{ mask, WebkitMask: mask }} className={`inline-block bg-current ${className}`} />;
  }
  if (picture) return <img src={picture} alt="" aria-hidden className={`inline-block object-contain ${className}`} />;
  const drawing = drawingOf(icon);
  return (
    <svg viewBox={`0 0 ${drawing[0]?.length ?? 0} ${drawing.length}`} fill="currentColor" shapeRendering="crispEdges" aria-hidden className={className}>
      <path d={pathOf(drawing)} />
    </svg>
  );
}
