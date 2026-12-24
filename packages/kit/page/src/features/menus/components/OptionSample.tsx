import { pathOf } from "@/shared/lib";

/** An option as players see it. */
export function OptionSample({ name, show, icon }: { name: string; show: string; icon: readonly string[] }) {
  return (
    <span className="sample">
      <span className="sample__button">
        {show !== "text" && (
          <svg className="sample__icon" viewBox="0 0 16 16" aria-hidden="true">
            <path d={pathOf(icon)} />
          </svg>
        )}
        {show !== "icon" && name}
      </span>
    </span>
  );
}
