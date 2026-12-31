import type { ReactNode } from "react";
import { PreviewZoom } from "./PreviewZoom";
import { useFit } from "./useFit";
import { useZoom } from "./useZoom";
import { clampView } from "./utils";

interface PreviewStageProps {
  /** The size of what stands in it, at full size. */
  width: number;
  height: number;
  /** Shown over it at its own size, by its left side. */
  actions: ReactNode;
  children: (scale: number) => ReactNode;
}

/** Where the preview stands: shrunk to fit, and from there zoomed and moved at will. */
export function PreviewStage({ width, height, actions, children }: PreviewStageProps) {
  const { ref, place, scale } = useFit(width, height);
  const base = { width: width * scale, height: height * scale };
  const { view, zoomTo, fit } = useZoom(ref, base);
  const { zoom, x, y } = clampView(view, base, place);
  const shown = { width: base.width * zoom, height: base.height * zoom };
  const isBigger = shown.width > place.width + 1 || shown.height > place.height + 1;
  return (
    <div className="layout-view">
      <div ref={ref} className="layout-stage" data-bigger={isBigger}>
        {/* Before the frame, so Tab reaches them next to the background. */}
        <div className="layout-float" style={{ left: Math.max(0, (place.width - shown.width) / 2 + x) }}>
          {actions}
        </div>
        {/* The scaled frame keeps its full size for the page, so its place is made as small as it looks. */}
        <div className="layout-wrap" style={{ ...shown, transform: `translate(calc(-50% + ${x}px), calc(-50% + ${y}px))` }}>
          {children(scale * zoom)}
        </div>
      </div>
      <PreviewZoom zoom={zoom} onZoom={zoomTo} onFit={fit} />
    </div>
  );
}
