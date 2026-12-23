import { useEffect, useRef } from "react";
import type { Option } from "../../views";
import type { OptionListProps } from "./types";
import { isWide, labelParts } from "./utils";

/** A numbered list for mouse and keyboard; on touch screens, two columns of buttons (options with a detail or a long label take both). */
export function OptionList<T extends Pick<Option, "label" | "detail" | "portrait">>({ options, selected, onChoose, onHover, follow = true }: OptionListProps<T>) {
  const listRef = useRef<HTMLOListElement>(null);

  // Long panels scroll on their own: keep the highlighted option in view while moving with the arrows.
  useEffect(() => {
    if (follow) listRef.current?.children[selected]?.scrollIntoView({ block: "nearest" });
  }, [selected, follow]);

  return (
    <ol ref={listRef} className="mt-2 flow-root list-none p-0 pointer-coarse:grid pointer-coarse:grid-flow-dense pointer-coarse:grid-cols-2 pointer-coarse:gap-2">
      {options.map((option, i) => {
        const active = i === selected;
        return (
          <li key={i} className={isWide(option) ? "pointer-coarse:col-span-2" : undefined}>
            <button
              type="button"
              tabIndex={-1}
              aria-current={active || undefined}
              onClick={() => onChoose(option)}
              // Not onMouseEnter: that one also fires when the list scrolls under a still mouse, and the highlight would jump.
              onMouseMove={(event) => {
                if (!active && (event.movementX || event.movementY)) onHover(i);
              }}
              className={`block w-full cursor-pointer overflow-x-auto whitespace-pre py-1 text-left font-mono focus-visible:outline-none pointer-coarse:h-full pointer-coarse:min-h-11 pointer-coarse:whitespace-normal pointer-coarse:border pointer-coarse:border-dim pointer-coarse:px-3 pointer-coarse:py-2 pointer-coarse:active:border-accent pointer-coarse:active:bg-accent/20 ${active ? "text-accent" : "text-fg"}`}
            >
              {/* Nothing is highlighted on touch screens, so each button has its own; with a mouse the panel shows it. */}
              {option.portrait && <img src={option.portrait} alt="" className="float-left mr-3 hidden size-16 object-contain pointer-coarse:block" />}
              <span className="pointer-coarse:hidden">{`${active ? ">" : " "} [${i + 1}] `}</span>
              <span className="pointer-coarse:hidden">{option.label}</span>
              <span className="hidden flex-wrap gap-x-[2ch] pointer-coarse:flex">
                {labelParts(option.label).map((part) => <span key={part}>{part}</span>)}
              </span>
              {option.detail && <span className="block whitespace-pre-wrap pl-[6ch] text-dim pointer-coarse:pl-0">{option.detail}</span>}
            </button>
          </li>
        );
      })}
    </ol>
  );
}
