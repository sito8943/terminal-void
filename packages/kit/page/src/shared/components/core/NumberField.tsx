import type { ComponentPropsWithRef } from "react";
import { Field } from "./Field";
import type { Commit, FieldProps } from "./types";
import { useDraft } from "./useDraft";
import { readNumber } from "./utils";

interface NumberFieldProps extends FieldProps, Omit<ComponentPropsWithRef<"input">, "id" | "className" | "value" | "min" | "max" | "required" | "type" | "onChange" | "onBlur" | "onKeyDown"> {
  value: number | null;
  min?: number;
  max?: number;
  isDecimal?: boolean;
  isRequired?: boolean;
  /** What to say when what is written is not a number that fits. */
  invalidText: string;
  onCommit: Commit<number | null>;
}

/** Not type="number": there the mouse wheel changes the value, and a typo reads as empty. */
export function NumberField({ label, isLabelHidden, hint, info, error, warning, value, min, max, isDecimal, isRequired, invalidText, onCommit, ...rest }: NumberFieldProps) {
  const { input, isWrong } = useDraft({ text: value === null ? "" : String(value), read: (text) => readNumber(text, { min, max, isDecimal, isRequired }), onCommit });
  return (
    <Field {...{ label, isLabelHidden, hint, info, warning }} error={isWrong ? invalidText : error}>
      {(control) => <input {...rest} {...input} {...control} className="control control--number" inputMode={min !== undefined && min >= 0 ? (isDecimal ? "decimal" : "numeric") : "text"} autoComplete="off" aria-required={isRequired} />}
    </Field>
  );
}
