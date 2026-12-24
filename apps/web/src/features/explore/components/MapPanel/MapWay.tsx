import { showOf } from "@/shared/lib/icons";
import { MAP_MARKS } from "@/shared/views";
import { OptionIcon } from "@/shared/components/OptionIcon";
import { STOP_BOX } from "./constants";
import type { MapWayProps } from "./types";

/** Rooms one under another, joined by a line; the shorter ways come out to the right of it. */
export function MapWay({ way }: MapWayProps) {
  return (
    <ol className="list-none p-0">
      {way.map(({ state, name, notes, sides }, i) => (
        // The line to the next room is the border of what hangs from this one.
        <li key={i}>
          <div aria-current={state === "here" ? "location" : undefined} className={`w-fit border-2 px-3 py-1.5 text-lg leading-snug ${STOP_BOX[state]}`}>
            {MAP_MARKS[state]} {name}
          </div>
          <div className={`ml-5 border-l-2 pl-4 ${i < way.length - 1 ? "min-h-5 border-fg/60 pb-3" : "border-transparent"}`}>
            {notes.map(({ text, icon }) => (
              <p key={text} className={`flex items-center gap-2 pt-1.5 ${icon === "boss" ? "text-bad" : "text-story"}`}>
                {icon && showOf({ icon }) !== "text" && <OptionIcon icon={icon} className="size-5 shrink-0" />}
                {text}
              </p>
            ))}
            {sides.map((side, n) => (
              <div key={n} className="relative pt-3 before:absolute before:top-8 before:-left-4 before:w-4 before:border-t-2 before:border-fg/60">
                <MapWay way={side} />
              </div>
            ))}
          </div>
        </li>
      ))}
    </ol>
  );
}
