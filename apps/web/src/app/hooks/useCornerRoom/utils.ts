import { CORNER_GAP } from "./constants";
import type { Box, RowBox } from "./types";

/** The height a row of corners takes from the column: what the corners over it need, 0 when all of them are beside it. */
export function roomFor(edge: "top" | "bottom", row: RowBox, corners: readonly Box[], column: Pick<Box, "offsetLeft" | "offsetWidth">): number {
  const over = corners.filter((corner) => corner.offsetLeft < column.offsetLeft + column.offsetWidth && corner.offsetLeft + corner.offsetWidth > column.offsetLeft);
  return Math.max(0, ...over.map((corner) => (edge === "top" ? corner.offsetTop + corner.offsetHeight : row.offsetHeight - corner.offsetTop) + CORNER_GAP));
}
