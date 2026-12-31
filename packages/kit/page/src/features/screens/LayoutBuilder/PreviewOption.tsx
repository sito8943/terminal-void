import type { CSSProperties, ReactNode } from "react";
import { SampleIcon } from "@/features/screens/components/SampleIcon";
import type { OptionView } from "./types";

interface PreviewOptionProps {
  option: OptionView;
  className: string;
  style?: CSSProperties | undefined;
  /** Written before it, like its number in the list. */
  mark?: ReactNode;
}

/** An option as the game shows it. */
export function PreviewOption({ option: { says, show, icon, picture, size }, className, style, mark }: PreviewOptionProps) {
  return (
    <span className={`layout-option ${className}`} style={style} title={says}>
      {mark}
      {show !== "text" && <SampleIcon icon={icon} picture={picture} size={size} />}
      {show === "icon" ? <span className="layout-option__hidden">{says}</span> : <span>{says}</span>}
    </span>
  );
}
