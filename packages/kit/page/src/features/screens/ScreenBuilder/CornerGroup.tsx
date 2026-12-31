import type { LayoutCorner, OptionLayout } from "@terminal-void/look";
import { WORDS } from "@/lang";
import { MovePad } from "./MovePad";
import { PreviewOption } from "./PreviewOption";
import type { OptionView } from "./types";
import { styleOf } from "./views";

interface CornerGroupProps {
  corner: LayoutCorner;
  options: readonly OptionView[];
  /** The exits' pad stands in this corner. */
  hasPad: boolean;
  optionOf: (id: string) => OptionView;
  layout: OptionLayout;
  onPick: (id: string) => void;
  /** The box around the group was pressed. */
  onBox: () => void;
}

/** What the app puts in a corner of the screen: a row of options in their box, and the movement pad. */
export function CornerGroup({ corner, options, hasPad, optionOf, layout: { corner: box, button }, onPick, onBox }: CornerGroupProps) {
  return (
    <div className="layout-corner" role="group" aria-label={WORDS.layout.corners[corner]}>
      {(options.length > 0 || hasPad) && <button type="button" className="layout-corner__hit layout-hit" aria-label={WORDS.layout.editBox} title={WORDS.layout.editBox} onClick={onBox} />}
      {options.length > 0 && (
        <div className={box ? "layout-corner__box layout-corner__box--boxed" : "layout-corner__box"} style={styleOf(box)}>
          {options.map((option) => (
            <PreviewOption key={option.id} onPick={onPick} option={option} className="layout-corner__button" style={styleOf(button)} />
          ))}
        </div>
      )}
      {hasPad && <MovePad optionOf={optionOf} box={box} button={button} onPick={onPick} />}
    </div>
  );
}
