import { useEffect, useRef, type MouseEvent } from "react";
import { showOf } from "@/shared/lib/icons";
import { OptionIcon } from "@/shared/components/OptionIcon";
import type { ListedOption, OptionListProps } from "./types";
import { fullRows, labelParts } from "./utils";

/**
 * A numbered list for mouse and keyboard; on touch screens, two columns of buttons (options with a detail or a long label, or
 * alone in their row, take both). Options that are only an icon come last (`iconsLast`) and share one row, that stays in
 * view at the bottom of a panel that scrolls (so the list has no box of its own: the panel holds the row).
 */
export function OptionList<T extends ListedOption>({ options, selected, onChoose, onHover, follow = true }: OptionListProps<T>) {
  const listRef = useRef<HTMLDivElement>(null);
  const numbered = options.map((option, i) => ({ option, i, show: showOf(option) }));
  const small = numbered.filter(({ show }) => show === "icon");
  const written = numbered.filter(({ show }) => show !== "icon");
  const full = fullRows(written.map(({ option }) => option));
  const hasPictures = written.some(({ option }) => option.picture);
  const current = small.find(({ i }) => i === selected)?.option;

  // Long panels scroll on their own: keep the highlighted option in view while moving with the arrows.
  useEffect(() => {
    if (follow) listRef.current?.querySelector("[aria-current]")?.scrollIntoView({ block: "nearest" });
  }, [selected, follow]);

  const events = (option: T, i: number) => ({
    type: "button" as const,
    tabIndex: -1,
    "aria-current": i === selected || undefined,
    onClick: () => onChoose(option),
    // Not onMouseEnter: that one also fires when the list scrolls under a still mouse, and the highlight would jump.
    onMouseMove: (event: MouseEvent) => {
      if (i !== selected && (event.movementX || event.movementY)) onHover(i);
    },
  });
  const color = (i: number) => (i === selected ? "text-accent" : "text-fg");
  const mark = (i: number) => `${i === selected ? ">" : " "} [${i + 1}] `;

  return (
    <div ref={listRef} className="contents">
      <ol className="mt-2 flow-root list-none p-0 pointer-coarse:grid pointer-coarse:grid-flow-dense pointer-coarse:grid-cols-2 pointer-coarse:gap-2">
        {written.map(({ option, i, show }, n) => (
          <li key={i} className={full[n] ? "pointer-coarse:col-span-2" : undefined}>
            <button
              {...events(option, i)}
              className={`${small.length > 0 ? "scroll-mb-32" : ""} block w-full cursor-pointer overflow-x-auto whitespace-pre py-1 text-left font-mono focus-visible:outline-none pointer-coarse:h-full pointer-coarse:min-h-11 pointer-coarse:whitespace-normal pointer-coarse:border pointer-coarse:border-dim pointer-coarse:px-3 pointer-coarse:py-2 pointer-coarse:active:border-accent pointer-coarse:active:bg-accent/20 ${color(i)}`}
            >
              {/* Nothing is highlighted on touch screens, so each button has its own; with a mouse the panel shows it. */}
              {option.portrait && <img src={option.portrait} alt="" className="float-left mr-3 hidden size-16 object-contain pointer-coarse:block" />}
              {option.picture && <img src={option.picture} alt="" className="float-left mr-3 hidden size-16 object-contain pointer-coarse:block" />}
              <span className="pointer-coarse:hidden">{mark(i)}</span>
              {/* The ones without a picture leave its place, so the names line up. */}
              {hasPictures && (
                <span className="mr-2 inline-block size-10 align-middle pointer-coarse:hidden">
                  {option.picture && <img src={option.picture} alt="" className="size-full object-contain" />}
                </span>
              )}
              {option.icon && show === "both" && <OptionIcon icon={option.icon} className="mr-2 inline-block size-5 align-[-0.25em] pointer-coarse:hidden" />}
              <span className="pointer-coarse:hidden">{option.label}</span>
              <span className="hidden items-center gap-2 pointer-coarse:flex">
                {option.icon && show === "both" && <OptionIcon icon={option.icon} className="size-5 shrink-0" />}
                <span className="flex flex-wrap gap-x-[2ch]">
                  {labelParts(option.label).map((part) => <span key={part}>{part}</span>)}
                </span>
              </span>
              {option.detail && <span className="block whitespace-pre-wrap pl-[6ch] text-dim pointer-coarse:pl-0">{option.detail}</span>}
            </button>
          </li>
        ))}
      </ol>
      {small.length > 0 && (
        <div className="sticky -bottom-3 -mb-3 flex flex-wrap items-center gap-x-[3ch] bg-bg pb-3 short:-bottom-2 short:-mb-2 short:pb-2">
          <ol className="flex list-none flex-wrap gap-x-[2ch] p-0 pointer-coarse:mt-2 pointer-coarse:w-full pointer-coarse:gap-2">
            {small.map(({ option, i }) => (
              <li key={i} className="pointer-coarse:min-w-11 pointer-coarse:flex-1">
                <button
                  {...events(option, i)}
                  aria-label={option.label}
                  className={`flex cursor-pointer items-center whitespace-pre py-1 font-mono focus-visible:outline-none pointer-coarse:min-h-11 pointer-coarse:w-full pointer-coarse:justify-center pointer-coarse:border pointer-coarse:border-dim pointer-coarse:active:border-accent pointer-coarse:active:bg-accent/20 ${color(i)}`}
                >
                  <span className="pointer-coarse:hidden">{mark(i)}</span>
                  {option.icon && <OptionIcon icon={option.icon} className="size-5 pointer-coarse:size-6" />}
                </button>
              </li>
            ))}
          </ol>
          {/* After the row, and as tall without a name, so nothing moves under the mouse. */}
          <span aria-hidden className="min-h-[1lh] font-mono text-dim pointer-coarse:hidden">{current?.label}</span>
        </div>
      )}
    </div>
  );
}
