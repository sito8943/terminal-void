import type { ComponentPropsWithRef } from "react";
import { Field } from "./Field";
import type { FieldProps } from "./types";

type TextFieldProps = FieldProps & Omit<ComponentPropsWithRef<"input">, "id" | "className">;

export function TextField({ label, isLabelHidden, hint, info, error, warning, ...input }: TextFieldProps) {
  return <Field {...{ label, isLabelHidden, hint, info, error, warning }}>{(control) => <input {...input} {...control} className="control" />}</Field>;
}
