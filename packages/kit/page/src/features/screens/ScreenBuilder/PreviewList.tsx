import { WORDS } from "@/lang";
import { PreviewOption } from "./PreviewOption";
import type { AppRow, OptionView } from "./types";

interface PreviewListProps {
  options: readonly OptionView[];
  /** Phones and tablets show buttons; a computer a numbered list. */
  isTouch: boolean;
  onPick: (id: string) => void;
  /** The rows the app puts before the options. */
  rows?: readonly AppRow[] | undefined;
  onRow: (text: readonly string[]) => void;
}

/** The panel's list, as the game draws it: the written options, then the ones that are only an icon in a row. */
export function PreviewList({ options, isTouch, onPick, rows = [], onRow }: PreviewListProps) {
  const markOf = (i: number) => (isTouch ? undefined : <span aria-hidden="true">[{i + 1}]</span>);
  const numbered = options.map((option, i) => ({ option, mark: markOf(rows.length + i) }));
  const written = numbered.filter(({ option }) => option.show !== "icon");
  const small = numbered.filter(({ option }) => option.show === "icon");
  return (
    <div className={isTouch ? "layout-list layout-list--touch" : "layout-list"}>
      <div className="layout-list__written">
        {rows.map(({ label, detail, text }, i) => {
          const inside = (
            <>
              {markOf(i)}
              <span>
                {label}
                {detail && <small>{detail}</small>}
              </span>
            </>
          );
          const className = detail ? "layout-option layout-list__one layout-list__one--wide" : "layout-option layout-list__one";
          return text ? (
            <button type="button" key={label} className={`${className} layout-hit`} title={WORDS.layout.editTexts} onClick={() => onRow(text)}>
              {inside}
            </button>
          ) : (
            <span key={label} className={className}>
              {inside}
            </span>
          );
        })}
        {written.map(({ option, mark }) => (
          <PreviewOption key={option.id} onPick={onPick} option={option} mark={mark} className={option.wide ? "layout-list__one layout-list__one--wide" : "layout-list__one"} />
        ))}
      </div>
      {small.length > 0 && (
        <div className="layout-list__icons">
          {small.map(({ option, mark }) => (
            <PreviewOption key={option.id} onPick={onPick} option={option} mark={mark} className="layout-list__one" />
          ))}
        </div>
      )}
    </div>
  );
}
