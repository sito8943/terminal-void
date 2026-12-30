import { useId } from "react";
import type { Option } from "./types";

interface ChoiceFieldProps {
  label: string;
  value: string;
  options: readonly Option[];
  "data-key"?: string;
  onChange: (next: string) => void;
}

/** One of a few, all of them in sight. */
export function ChoiceField({ label, value, options, onChange, ...rest }: ChoiceFieldProps) {
  const id = useId();
  return (
    <div {...rest} className="field" role="group" aria-labelledby={id}>
      <span id={id} className="field__label">
        {label}
      </span>
      <div className="choices">
        {options.map((one) => (
          <button key={one.value} type="button" className="choices__one" aria-pressed={one.value === value} onClick={() => one.value !== value && onChange(one.value)}>
            {one.label}
          </button>
        ))}
      </div>
    </div>
  );
}
