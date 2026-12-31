import { faChevronDown } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import type { ComponentPropsWithRef } from "react";
import { Field } from "./Field";
import type { FieldProps, Option, OptionGroup } from "./types";

interface SelectFieldProps extends FieldProps, Omit<ComponentPropsWithRef<"select">, "id" | "className" | "value" | "children" | "onChange" | "multiple"> {
  value: string;
  options: readonly (Option | OptionGroup)[];
  onChange: (value: string) => void;
}

const One = ({ value, label, disabled }: Option) => (
  <option value={value} disabled={disabled}>
    {label}
  </option>
);

/** The browser's own select: phones open their own list, and the keyboard works as everywhere. */
export function SelectField({ label, isLabelHidden, hint, info, error, warning, options, onChange, ...select }: SelectFieldProps) {
  return (
    <Field {...{ label, isLabelHidden, hint, info, error, warning }}>
      {(control) => (
        <span className="select">
          <select {...select} {...control} className="control select__control" onChange={(event) => onChange(event.target.value)}>
            {options.map((option) =>
              "options" in option ? (
                <optgroup key={`group ${option.label}`} label={option.label}>
                  {option.options.map((one) => (
                    <One key={one.value} {...one} />
                  ))}
                </optgroup>
              ) : (
                <One key={option.value} {...option} />
              ),
            )}
          </select>
          <FontAwesomeIcon className="select__chevron" icon={faChevronDown} />
        </span>
      )}
    </Field>
  );
}
