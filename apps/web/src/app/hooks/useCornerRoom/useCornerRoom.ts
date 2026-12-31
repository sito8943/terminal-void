import { useCallback, useState, type RefObject } from "react";
import { roomFor } from "./utils";

/**
 * The height to leave in the column for the row of corners given the ref, kept up to date; 0 without one, or when its
 * corners don't reach over the column. `content`: another one when the corners of the row may be others.
 */
export function useCornerRoom(edge: "top" | "bottom", column: RefObject<HTMLElement | null>, content: unknown): [ref: (row: HTMLElement | null) => void | (() => void), height: number] {
  const [height, setHeight] = useState(0);
  const ref = useCallback(
    (row: HTMLElement | null) => {
      if (!row || typeof ResizeObserver === "undefined") return;
      const corners = [...row.children].filter((child) => child instanceof HTMLElement);
      const observer = new ResizeObserver(() => {
        if (column.current) setHeight(roomFor(edge, row, corners, column.current));
      });
      // The row changes width with the window, and so does the column's place.
      [row, ...corners].forEach((element) => observer.observe(element));
      return () => {
        observer.disconnect();
        setHeight(0);
      };
    },
    [edge, column, content],
  );
  return [ref, height];
}
