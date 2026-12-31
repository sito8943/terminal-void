import { Field } from "./Field";
import type { FieldProps } from "./types";
import { useNativeChange } from "./useNativeChange";

interface RangeFieldProps extends FieldProps {
  value: number;
  min: number;
  max: number;
  /** Written after the number: "%". */
  unit?: string;
  onCommit: (value: number) => void;
}

/** A slider, with its number beside it. */
export function RangeField({ label, isLabelHidden, hint, info, error, warning, value, min, max, unit = "", onCommit }: RangeFieldProps) {
  const input = useNativeChange(String(value), (next) => onCommit(Number(next)));
  return (
    <Field {...{ label, isLabelHidden, hint, info, error, warning }}>
      {(control) => (
        <span className="range">
          <input {...control} {...input} type="range" min={min} max={max} />
          <output>
            {input.value}
            {unit}
          </output>
        </span>
      )}
    </Field>
  );
}
