import type { ComponentPropsWithoutRef } from "react";

interface PickerProps extends Omit<ComponentPropsWithoutRef<"select">, "onChange" | "value" | "children"> {
  /** Value and text of each one. */
  choices: readonly (readonly [string, string])[];
  value: string;
  onPick: (value: string) => void;
}

export function Picker({ choices, onPick, ...props }: PickerProps) {
  return (
    <select {...props} className="control" onChange={(event) => onPick(event.target.value)}>
      {choices.map(([value, text]) => (
        <option key={value} value={value}>
          {text}
        </option>
      ))}
    </select>
  );
}
