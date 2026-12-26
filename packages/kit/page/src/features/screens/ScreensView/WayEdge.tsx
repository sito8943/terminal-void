import { faBolt } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { BaseEdge, EdgeLabelRenderer, getBezierPath, type EdgeProps } from "@xyflow/react";
import { memo } from "react";
import { WORDS } from "@/lang";
import { pathOf } from "@/shared/lib";
import type { ScreenWay } from "./types";

/** A path bent away from the cards it jumps over, and its middle. */
function arcOf(sx: number, sy: number, tx: number, ty: number): [string, number, number] {
  const isRow = Math.abs(tx - sx) > Math.abs(ty - sy);
  const lift = Math.min(260, Math.max(Math.abs(tx - sx), Math.abs(ty - sy)) * 0.3);
  const [c1x, c1y, c2x, c2y] = isRow ? [sx + (tx - sx) / 4, sy - lift, tx - (tx - sx) / 4, ty - lift] : [sx + lift, sy + (ty - sy) / 4, tx + lift, ty - (ty - sy) / 4];
  return [`M${sx},${sy} C${c1x},${c1y} ${c2x},${c2y} ${tx},${ty}`, (sx + 3 * c1x + 3 * c2x + tx) / 8, (sy + 3 * c1y + 3 * c2y + ty) / 8];
}

/** A way between screens, with the icon of the option that takes players there on it (as a storyboard's segue). */
export const WayEdge = memo(function WayEdge({ id, sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, markerEnd, data }: EdgeProps<ScreenWay>) {
  const [path, x, y] = data?.isArc ? arcOf(sourceX, sourceY, targetX, targetY) : getBezierPath({ sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition });
  const [icon, ...more] = data?.icons ?? [];
  return (
    <>
      <BaseEdge id={id} path={path} markerEnd={markerEnd} />
      <EdgeLabelRenderer>
        <span className={data?.isHot ? "way-icon way-icon--hot" : "way-icon"} style={{ transform: `translate(-50%, -50%) translate(${x}px, ${y}px)` }} title={icon ? undefined : WORDS.screens.byItself}>
          {icon ? (
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d={pathOf(icon)} />
            </svg>
          ) : (
            <FontAwesomeIcon icon={faBolt} />
          )}
          {more.length > 0 && <small>{more.length + 1}</small>}
        </span>
      </EdgeLabelRenderer>
    </>
  );
});
