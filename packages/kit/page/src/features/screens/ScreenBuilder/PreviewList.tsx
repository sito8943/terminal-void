import { PreviewOption } from "./PreviewOption";
import type { OptionView } from "./types";

interface PreviewListProps {
  options: readonly OptionView[];
  /** Phones and tablets show buttons; a computer a numbered list. */
  isTouch: boolean;
  onPick: (id: string) => void;
}

/** The panel's list, as the game draws it: the written options, then the ones that are only an icon in a row. */
export function PreviewList({ options, isTouch, onPick }: PreviewListProps) {
  const numbered = options.map((option, i) => ({ option, mark: isTouch ? undefined : <span aria-hidden="true">[{i + 1}]</span> }));
  const written = numbered.filter(({ option }) => option.show !== "icon");
  const small = numbered.filter(({ option }) => option.show === "icon");
  return (
    <div className={isTouch ? "layout-list layout-list--touch" : "layout-list"}>
      <div className="layout-list__written">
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
