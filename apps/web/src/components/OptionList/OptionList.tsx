import { useEffect, useRef } from "react";
import type { Option } from "../../views";
import type { OptionListProps } from "./types";

export function OptionList<T extends Pick<Option, "label" | "detail">>({ options, selected, onChoose, onHover }: OptionListProps<T>) {
  const listRef = useRef<HTMLOListElement>(null);

  // Long panels scroll on their own: keep the highlighted option in view while moving with the arrows.
  useEffect(() => {
    listRef.current?.children[selected]?.scrollIntoView({ block: "nearest" });
  }, [selected]);

  return (
    <ol ref={listRef} className="mt-2 list-none p-0">
      {options.map((option, i) => {
        const active = i === selected;
        return (
          <li key={i}>
            <button
              type="button"
              tabIndex={-1}
              aria-current={active || undefined}
              onClick={() => onChoose(option)}
              // Not onMouseEnter: that one also fires when the list scrolls under a still mouse, and the highlight would jump.
              onMouseMove={(event) => {
                if (!active && (event.movementX || event.movementY)) onHover(i);
              }}
              className={`block w-full cursor-pointer overflow-x-auto whitespace-pre py-1 text-left font-mono focus-visible:outline-none ${active ? "text-accent" : "text-fg"}`}
            >
              {active ? ">" : " "} [{i + 1}] {option.label}
              {option.detail && <span className="block whitespace-pre-wrap pl-[6ch] text-dim">{option.detail}</span>}
            </button>
          </li>
        );
      })}
    </ol>
  );
}
