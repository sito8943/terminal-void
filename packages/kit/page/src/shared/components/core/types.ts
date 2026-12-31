import type { ReactNode } from "react";

/** What every field takes. Its words come from who uses it. */
export interface FieldProps {
  label: string;
  /** The label is only for screen readers: something else on the page already says it. */
  isLabelHidden?: boolean;
  hint?: ReactNode;
  /** Said by an info icon next to the label, on hover or focus: for what would be a long hint. */
  info?: string;
  error?: ReactNode;
  warning?: ReactNode;
}

/** What joins a control to its label and its notes. */
export interface ControlProps {
  id: string;
  "aria-label": string | undefined;
  "aria-describedby": string | undefined;
  "aria-invalid": true | undefined;
}

export interface Option {
  value: string;
  label: string;
  disabled?: boolean;
}
export interface OptionGroup {
  label: string;
  options: readonly Option[];
}

/** For a value that is stored when its field is left. False: it was not stored, so the field keeps what was written. */
export type Commit<T> = (value: T) => boolean | void | Promise<boolean | void>;
