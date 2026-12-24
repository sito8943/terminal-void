import { useId, type ReactNode } from "react";
import { Note } from "./Note";
import type { ControlProps, FieldProps } from "./types";

/** The label, the hint and the notes around a control. */
export function Field({ label, isLabelHidden = false, hint, error, warning, children }: FieldProps & { children: (control: ControlProps) => ReactNode }) {
  const id = useId();
  const notes = [hint && `${id}-hint`, error && `${id}-error`, warning && `${id}-warning`].filter(Boolean);
  return (
    <div className="field">
      {!isLabelHidden && (
        <label className="field__label" htmlFor={id}>
          {label}
        </label>
      )}
      {children({
        id,
        "aria-label": isLabelHidden ? label : undefined,
        "aria-describedby": notes.join(" ") || undefined,
        "aria-invalid": error ? true : undefined,
      })}
      {hint && (
        <p id={`${id}-hint`} className="hint">
          {hint}
        </p>
      )}
      {error && (
        <Note id={`${id}-error`} tone="error">
          {error}
        </Note>
      )}
      {warning && (
        <Note id={`${id}-warning`} tone="warning">
          {warning}
        </Note>
      )}
    </div>
  );
}
