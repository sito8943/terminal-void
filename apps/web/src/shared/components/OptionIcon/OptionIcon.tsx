import type { OptionIcon as Icon } from "@terminal-void/look";
import { drawingOf, pathOf } from "@/shared/lib/icons";

/** An option's icon, in the color of the text around it. */
export function OptionIcon({ icon, className }: { icon: Icon; className: string }) {
  const drawing = drawingOf(icon);
  return (
    <svg viewBox={`0 0 ${drawing[0]?.length ?? 0} ${drawing.length}`} fill="currentColor" shapeRendering="crispEdges" aria-hidden className={className}>
      <path d={pathOf(drawing)} />
    </svg>
  );
}
