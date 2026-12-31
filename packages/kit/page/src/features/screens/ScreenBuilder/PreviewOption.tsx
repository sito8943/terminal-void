import type { CSSProperties, ReactNode } from "react";
import { SampleIcon } from "@/features/screens/components/SampleIcon";
import { WORDS } from "@/lang";
import type { OptionView } from "./types";

interface PreviewOptionProps {
  option: OptionView;
  className: string;
  style?: CSSProperties | undefined;
  /** Written before it, like its number in the list. */
  mark?: ReactNode;
  onPick: (id: string) => void;
}

/** An option as the game shows it; pressed, the page shows its card. */
export function PreviewOption({ option: { id, says, show, icon, picture, size }, className, style, mark, onPick }: PreviewOptionProps) {
  return (
    <button type="button" className={`layout-option layout-hit ${className}`} style={style} aria-label={WORDS.layout.editOption(says)} title={says} onClick={() => onPick(id)}>
      {mark}
      {show !== "text" && <SampleIcon icon={icon} picture={picture} size={size} />}
      {show !== "icon" && <span>{says}</span>}
    </button>
  );
}
