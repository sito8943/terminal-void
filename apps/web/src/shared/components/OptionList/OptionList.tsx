import { useEffect, useRef, useState, type MouseEvent } from "react";
import { showOf, sizeOf } from "@/shared/lib/icons";
import { OptionIcon } from "@/shared/components/OptionIcon";
import { useLocale } from "@/shared/providers";
import type { ListedOption, OptionListProps } from "./types";
import { fullRows, labelParts } from "./utils";

/**
 * A numbered list for mouse and keyboard; on touch screens, two columns of buttons (options with a detail or a long label, or
 * alone in their row, take both). Options that are only an icon come last (`iconsLast`) and share one row, that stays in
 * view at the bottom of a panel that scrolls (so the list has no box of its own: the panel holds the row). An option's tip
 * waits behind an info button at its right, so long explanations don't take the screen.
 */
export function OptionList<T extends ListedOption>({ options, hidden, selected, onChoose, onHover, follow = true }: OptionListProps<T>) {
  const { t } = useLocale();
  const listRef = useRef<HTMLDivElement>(null);
  const [tipOpen, setTipOpen] = useState<number>();
  // Another screen, another list: no tip stays open.
  useEffect(() => setTipOpen(undefined), [options]);
  const numbered = options.flatMap((option, i) => (hidden?.has(i) ? [] : [{ option, i, show: showOf(option) }]));
  const small = numbered.filter(({ show }) => show === "icon");
  const written = numbered.filter(({ show }) => show !== "icon");
  const full = fullRows(written.map(({ option }) => option));
  const hasPictures = written.some(({ option }) => option.picture);
  const current = small.find(({ i }) => i === selected)?.option;
  const hasRow = small.length > 0;
  // Icons of different sizes sit in a place as wide as the biggest, so the names still line up.
  const sizes = written.flatMap(({ option, show }) => (option.icon && show === "both" ? [sizeOf(option.icon)] : []));
  const widest = sizes.some((size) => size !== undefined) ? Math.max(...sizes.map((size) => size ?? 20)) : undefined;
  // The row of icons only needs a solid background while text scrolls under it, which is when the end of the list is
  // out of view; the rest of the time it lets the picture behind the panel show, like the panel does.
  const endRef = useRef<HTMLSpanElement>(null);
  const [overText, setOverText] = useState(false);
  useEffect(() => {
    const end = endRef.current;
    if (!end) return;
    const observer = new IntersectionObserver(([entry]) => setOverText(entry ? !entry.isIntersecting : false));
    observer.observe(end);
    return () => observer.disconnect();
  }, [hasRow]);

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
          <li key={i} className={`relative flex flex-col ${full[n] ? "pointer-coarse:col-span-2" : ""}`}>
            <button
              {...events(option, i)}
              className={`${small.length > 0 ? "scroll-mb-32" : ""} ${option.tip ? "pr-10 pointer-coarse:pr-12" : ""} block w-full cursor-pointer overflow-x-auto whitespace-pre py-1 text-left font-mono focus-visible:outline-none pointer-coarse:flex-1 pointer-coarse:min-h-11 pointer-coarse:whitespace-normal pointer-coarse:border pointer-coarse:border-dim pointer-coarse:px-3 pointer-coarse:py-2 pointer-coarse:active:border-accent pointer-coarse:active:bg-accent/20 ${color(i)}`}
            >
              {/* Nothing is highlighted on touch screens, so each button has its own; with a mouse the panel shows it. */}
              {option.portrait && <img src={option.portrait} alt="" className="float-left mr-3 hidden size-16 object-contain pointer-coarse:block" />}
              {option.picture && <img src={option.picture} alt="" className="float-left mr-3 hidden size-16 object-contain pointer-coarse:block" />}
              <span className="pointer-coarse:hidden">{mark(i)}</span>
              {/* The ones without a picture leave its place, so the names line up; their icon, if any, takes it. */}
              {hasPictures && (
                <span style={widest !== undefined && widest > 40 ? { width: widest, height: widest } : undefined} className="mr-2 inline-flex size-10 items-center justify-center align-middle pointer-coarse:hidden">
                  {option.picture ? <img src={option.picture} alt="" className="size-10 object-contain" /> : option.icon && show === "both" && <OptionIcon icon={option.icon} size={sizeOf(option.icon)} className="size-5" />}
                </span>
              )}
              {option.icon && show === "both" && !hasPictures && widest === undefined && <OptionIcon icon={option.icon} className="mr-2 inline-block size-5 align-[-0.25em] pointer-coarse:hidden" />}
              {option.icon && show === "both" && !hasPictures && widest !== undefined && (
                <span style={{ width: widest }} className="mr-2 inline-flex justify-center align-middle pointer-coarse:hidden">
                  <OptionIcon icon={option.icon} size={sizeOf(option.icon)} className="size-5" />
                </span>
              )}
              <span className="pointer-coarse:hidden">{option.label}</span>
              <span className="hidden items-center gap-2 pointer-coarse:flex">
                {option.icon && show === "both" && <OptionIcon icon={option.icon} size={sizeOf(option.icon)} className="size-5 shrink-0" />}
                <span className="flex flex-wrap gap-x-[2ch]">
                  {labelParts(option.label).map((part) => <span key={part}>{part}</span>)}
                </span>
              </span>
              {option.detail && <span className="block whitespace-pre-wrap pl-[6ch] text-dim pointer-coarse:pl-0">{option.detail}</span>}
            </button>
            {option.tip && (
              <>
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label={t.ui.lines.moreAbout(option.label)}
                  aria-expanded={tipOpen === i}
                  aria-controls={`tip-${i}`}
                  onClick={() => setTipOpen(tipOpen === i ? undefined : i)}
                  className={`absolute top-0 right-0 flex size-8 cursor-pointer items-center justify-center focus-visible:outline-none pointer-coarse:size-11 ${tipOpen === i ? "text-accent" : "text-dim"} hover:text-accent`}
                >
                  <OptionIcon icon="help" className="size-4 pointer-coarse:size-5" />
                </button>
                {tipOpen === i && (
                  <span id={`tip-${i}`} role="note" className="block whitespace-pre-wrap py-1 pl-[6ch] font-mono text-dim pointer-coarse:-mt-px pointer-coarse:border pointer-coarse:border-t-0 pointer-coarse:border-dim pointer-coarse:px-3 pointer-coarse:pb-2">
                    {option.tip}
                  </span>
                )}
              </>
            )}
          </li>
        ))}
      </ol>
      {small.length > 0 && (
        // As wide as the panel, to its border: its background covers the text under it from edge to edge, not as a box of its own.
        <div className={`sticky -bottom-3 -mx-4 -mb-3 flex flex-wrap items-center gap-x-[3ch] px-4 ${overText ? "bg-bg" : ""} pb-3 short:-bottom-2 short:-mb-2 short:pb-2 pointer-coarse:-mx-2 pointer-coarse:px-2`}>
          <ol className="flex min-w-0 list-none flex-wrap gap-x-[2ch] p-0 pointer-coarse:mt-2 pointer-coarse:w-full pointer-coarse:gap-2">
            {small.map(({ option, i }) => (
              <li key={i} className="pointer-coarse:min-w-11 pointer-coarse:flex-1">
                <button
                  {...events(option, i)}
                  aria-label={option.label}
                  title={option.label}
                  className={`flex cursor-pointer items-center whitespace-pre py-1 font-mono focus-visible:outline-none pointer-coarse:min-h-11 pointer-coarse:w-full pointer-coarse:justify-center pointer-coarse:border pointer-coarse:border-dim pointer-coarse:active:border-accent pointer-coarse:active:bg-accent/20 ${color(i)}`}
                >
                  <span className="pointer-coarse:hidden">{mark(i)}</span>
                  {option.icon && <OptionIcon icon={option.icon} size={sizeOf(option.icon)} className="size-5 pointer-coarse:size-6" />}
                </button>
              </li>
            ))}
          </ol>
          {/* On a line of its own under the icons, as tall without a name, so nothing moves under the mouse and the icons wrap freely. */}
          <span aria-hidden className="min-h-[1lh] w-full truncate font-mono text-dim pointer-coarse:hidden">{current?.label}</span>
        </div>
      )}
      {small.length > 0 && <span ref={endRef} aria-hidden className="block h-px" />}
    </div>
  );
}
