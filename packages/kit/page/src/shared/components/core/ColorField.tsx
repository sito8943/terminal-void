import { Field } from "./Field";
import type { FieldProps } from "./types";
import { useNativeChange } from "./useNativeChange";

interface ColorFieldProps extends FieldProps {
  /** As #rrggbb. */
  value: string;
  onCommit: (value: string) => void;
}

/** The browser's own color picker. */
export function ColorField({ label, isLabelHidden, hint, info, error, warning, value, onCommit }: ColorFieldProps) {
  const input = useNativeChange(value, onCommit);
  return (
    <Field {...{ label, isLabelHidden, hint, info, error, warning }}>{(control) => <input {...control} {...input} type="color" className="control control--color" />}</Field>
  );
}
