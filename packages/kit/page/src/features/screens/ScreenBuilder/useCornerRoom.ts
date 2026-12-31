import { useCallback, useState, type RefObject } from "react";

/** Room between the column and the corners over it, as in the game. */
const CORNER_GAP = 8;

/**
 * As in the game: the height the text column leaves for a row of corners, 0 when none of them reaches over the column
 * (on a wide screen the corners stand beside it). Laid out sizes: the preview's scale doesn't count.
 */
export function useCornerRoom(edge: "top" | "bottom", column: RefObject<HTMLElement | null>) {
  const [height, setHeight] = useState(0);
  const ref = useCallback(
    (row: HTMLElement | null) => {
      if (!row) return;
      const measure = () => {
        const box = column.current;
        if (!box) return;
        const over = [...row.children].filter((corner): corner is HTMLElement => corner instanceof HTMLElement && corner.offsetWidth > 0 && corner.offsetLeft < box.offsetLeft + box.offsetWidth && corner.offsetLeft + corner.offsetWidth > box.offsetLeft);
        setHeight(Math.max(0, ...over.map((corner) => (edge === "top" ? corner.offsetTop + corner.offsetHeight : row.offsetHeight - corner.offsetTop) + CORNER_GAP)));
      };
      const observer = new ResizeObserver(measure);
      [row, ...row.children].forEach((element) => observer.observe(element));
      return () => {
        observer.disconnect();
        setHeight(0);
      };
    },
    [edge, column],
  );
  return [ref, height] as const;
}
