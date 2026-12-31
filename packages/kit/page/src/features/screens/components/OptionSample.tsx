import { SVG_ADDRESS } from "@terminal-void/web/icons";
import { pathOf } from "@/shared/lib";

interface OptionSampleProps {
  name: string;
  show: string;
  /** The 16×16 drawing, when there is no picture. */
  icon: readonly string[];
  /** The address of the game's picture of this icon. */
  picture?: string;
}

/** The icon as the game shows it: an svg in the text's color, another picture in its own colors. */
function SampleIcon({ icon, picture }: Pick<OptionSampleProps, "icon" | "picture">) {
  if (picture && SVG_ADDRESS.test(picture)) {
    const mask = `url(${JSON.stringify(picture)}) center / contain no-repeat`;
    return <span className="sample__icon sample__icon--tinted" style={{ mask, WebkitMask: mask }} aria-hidden="true" />;
  }
  if (picture) return <img className="sample__icon" src={picture} alt="" />;
  return (
    <svg className="sample__icon" viewBox="0 0 16 16" aria-hidden="true">
      <path d={pathOf(icon)} />
    </svg>
  );
}

/** An option as players see it. */
export function OptionSample({ name, show, icon, picture }: OptionSampleProps) {
  return (
    <span className="sample">
      <span className="sample__button">
        {show !== "text" && <SampleIcon icon={icon} picture={picture} />}
        {show !== "icon" && name}
      </span>
    </span>
  );
}
