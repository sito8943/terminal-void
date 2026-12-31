import { SampleIcon } from "./SampleIcon";

interface OptionSampleProps {
  name: string;
  show: string;
  /** The 16×16 drawing, when there is no picture. */
  icon: readonly string[];
  /** The address of the game's picture of this icon. */
  picture?: string;
  /** The icon's size in the menus, in CSS pixels. */
  size: number;
}

/** An option as players see it. */
export function OptionSample({ name, show, icon, picture, size }: OptionSampleProps) {
  return (
    <span className="sample">
      <span className="sample__button">
        {show !== "text" && <SampleIcon icon={icon} picture={picture} size={size} />}
        {show !== "icon" && name}
      </span>
    </span>
  );
}
