import { CornerBar } from "./CornerBar";
import { CORNER_ROWS } from "./constants";
import { MovePad } from "./MovePad";
import type { OptionCornersProps } from "./types";
import { groupOf } from "./utils";

/** The options that stand in the corners of the whole screen, over everything behind: rows of buttons, and the pad of the ways out. */
export function OptionCorners({ placed, visible, topRef, bottomRef, ...props }: OptionCornersProps) {
  return CORNER_ROWS.map(({ edge, corners, className }) =>
    corners.every((name) => placed.corners[name].length === 0) ? null : (
      <div
        key={edge}
        ref={edge === "top" ? topRef : bottomRef}
        className={`pointer-events-none absolute inset-x-0 z-10 flex justify-between gap-2 pr-[max(0.5rem,env(safe-area-inset-right))] pl-[max(0.5rem,env(safe-area-inset-left))] ${className} ${visible ? "" : "invisible"}`}
      >
        {corners.map((name, side) => {
          const indices = placed.corners[name];
          const isMove = (i: number) => groupOf(props.options[i] ?? {}) === "move";
          const bar = indices.filter((i) => !isMove(i));
          const pad = indices.filter(isMove);
          if (indices.length === 0) return null;
          return (
            <div key={name} className={`flex min-w-0 flex-col gap-2 ${side === 1 ? "ml-auto items-end justify-end" : "items-start justify-start"}`}>
              {bar.length > 0 && <CornerBar {...props} indices={bar} />}
              {pad.length > 0 && <MovePad {...props} indices={pad} />}
            </div>
          );
        })}
      </div>
    ),
  );
}
