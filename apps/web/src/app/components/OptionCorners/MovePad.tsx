import { OptionIcon } from "@/shared/components";
import { sizeOf } from "@/shared/lib/icons";
import { BUTTON_CLASS, PAD } from "./constants";
import type { CornerProps } from "./types";
import { buttonEvents } from "./utils";

/** The ways out that have a direction, as a pad: each button where its way goes, and under it where the highlighted one leads. */
export function MovePad(props: CornerProps) {
  const { options, indices, corner, button, selected } = props;
  const current = indices.includes(selected) ? options[selected] : undefined;
  return (
    <div style={{ background: corner?.background, borderRadius: corner?.radius }} className={`pointer-events-auto flex shrink-0 flex-col ${corner ? "p-1" : "p-0"}`}>
      <div className="grid grid-cols-[repeat(3,minmax(2.75rem,auto))] grid-rows-[repeat(3,minmax(2.75rem,auto))] gap-1">
        <span aria-hidden className="col-start-2 row-start-2 size-1.5 place-self-center rounded-full bg-dim" />
        {indices.map((i) => {
          const option = options[i];
          const place = PAD.find(({ icon }) => icon === option?.icon);
          if (!option?.icon || !place) return null;
          const name = option.detail ? `${option.label}. ${option.detail}` : option.label;
          return (
            <button
              key={i}
              {...buttonEvents(props, option, i)}
              aria-label={name}
              title={name}
              style={{ background: button?.background, borderRadius: button?.radius }}
              className={`${BUTTON_CLASS} relative ${place.className} ${place.icon === "goUp" || place.icon === "goDown" ? "ml-2" : ""} ${i === selected ? "border-accent text-accent" : "border-dim text-fg"}`}
            >
              <OptionIcon icon={option.icon} size={sizeOf(option.icon)} className="size-6" />
              {option.mark && <OptionIcon icon={option.mark} className="absolute right-0.5 bottom-0.5 size-3.5 text-warn" />}
            </button>
          );
        })}
      </div>
      {/* Always as tall, so the buttons don't move under the mouse; as wide as the pad, whatever the name. */}
      <p aria-hidden className="mt-1 h-[2lh] w-0 min-w-full overflow-hidden text-center font-mono text-sm">
        {current && <span className="bg-bg/80 px-1 text-accent">{current.label}</span>}
      </p>
    </div>
  );
}
