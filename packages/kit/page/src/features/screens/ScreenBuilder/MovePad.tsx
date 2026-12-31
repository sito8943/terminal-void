import type { BoxLook } from "@terminal-void/look";
import { WORDS } from "@/lang";
import { SampleIcon } from "@/features/screens/components/SampleIcon";
import { usualSize } from "@/shared/lib";
import { PAD, PAD_ICON } from "./constants";
import type { OptionView } from "./types";
import { styleOf } from "./views";

interface MovePadProps {
  optionOf: (id: string) => OptionView;
  box: BoxLook | undefined;
  button: BoxLook | undefined;
  onPick: (id: string) => void;
}

/** The exits with a direction: forward, left, right and back as a pad, up and down beside it. */
export function MovePad({ optionOf, box, button, onPick }: MovePadProps) {
  return (
    <div className={box ? "layout-pad layout-corner__box--boxed" : "layout-pad"} style={styleOf(box)} role="group" aria-label={WORDS.layout.pad}>
      <div className="layout-pad__grid">
        <span className="layout-pad__center" aria-hidden="true" />
        {PAD.map((id) => {
          const { says, icon, picture, size } = optionOf(id);
          return (
            <button type="button" key={id} className={`layout-option layout-hit layout-pad__key layout-pad__key--${id}`} style={styleOf(button)} aria-label={WORDS.layout.editOption(says)} title={says} onClick={() => onPick(id)}>
              {/* The pad's icons are a size bigger than the list's. */}
              <SampleIcon icon={icon} picture={picture} size={size === usualSize ? PAD_ICON : size} />
            </button>
          );
        })}
      </div>
      {/* The game keeps room here for where the highlighted exit leads. */}
      <span className="layout-pad__name" aria-hidden="true" />
    </div>
  );
}
