import type { ComponentPropsWithRef } from "react";
import { Field } from "./Field";
import type { FieldProps } from "./types";

type TextAreaFieldProps = FieldProps & Omit<ComponentPropsWithRef<"textarea">, "id" | "className">;

/** For more than a few words: it grows with what is written. */
export function TextAreaField({ label, isLabelHidden, hint, info, error, warning, ...textarea }: TextAreaFieldProps) {
  return <Field {...{ label, isLabelHidden, hint, info, error, warning }}>{(control) => <textarea {...textarea} {...control} className="control control--long" />}</Field>;
}
