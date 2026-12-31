import { SVG_ADDRESS } from "@terminal-void/web/icons";
import { pathOf } from "@/shared/lib";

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

/** The icon as the game shows it: an svg in the text's color, another picture in its own colors. */
function SampleIcon({ icon, picture, size }: Pick<OptionSampleProps, "icon" | "picture" | "size">) {
  const box = { width: size, height: size };
  if (picture && SVG_ADDRESS.test(picture)) {
    const mask = `url(${JSON.stringify(picture)}) center / contain no-repeat`;
    return <span className="sample__icon sample__icon--tinted" style={{ ...box, mask, WebkitMask: mask }} aria-hidden="true" />;
  }
  if (picture) return <img className="sample__icon" style={box} src={picture} alt="" />;
  return (
    <svg className="sample__icon" style={box} viewBox="0 0 16 16" aria-hidden="true">
      <path d={pathOf(icon)} />
    </svg>
  );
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
