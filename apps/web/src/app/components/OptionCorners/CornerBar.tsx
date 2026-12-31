import { OptionIcon } from "@/shared/components";
import { showOf, sizeOf } from "@/shared/lib/icons";
import { BUTTON_CLASS } from "./constants";
import type { CornerProps } from "./types";
import { buttonEvents } from "./utils";

/** The buttons of a corner as a row, shown as the game shows their icons. */
export function CornerBar(props: CornerProps) {
  const { options, indices, corner, button, selected } = props;
  return (
    <ul style={{ background: corner?.background, borderRadius: corner?.radius }} className={`pointer-events-auto flex min-w-0 list-none flex-wrap justify-[inherit] gap-2 ${corner ? "p-1" : "p-0"}`}>
      {indices.map((i) => {
        const option = options[i];
        if (!option) return null;
        const show = showOf(option);
        const iconOnly = show === "icon";
        return (
          <li key={i} className="flex max-w-full">
            <button
              {...buttonEvents(props, option, i)}
              aria-label={iconOnly ? option.label : undefined}
              title={iconOnly ? option.label : undefined}
              style={{ background: button?.background, borderRadius: button?.radius }}
              className={`${BUTTON_CLASS} min-w-9 px-2 py-1 pointer-coarse:min-h-11 pointer-coarse:min-w-11 ${i === selected ? "border-accent text-accent" : "border-dim text-fg"}`}
            >
              {option.icon && show !== "text" && <OptionIcon icon={option.icon} size={sizeOf(option.icon)} className="size-5 shrink-0 pointer-coarse:size-6" />}
              {!iconOnly && <span className="min-w-0 break-words">{option.label}</span>}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
