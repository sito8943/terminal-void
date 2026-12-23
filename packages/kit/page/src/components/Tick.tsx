import type { ComponentPropsWithoutRef } from "react";

interface TickProps extends Omit<ComponentPropsWithoutRef<"input">, "onChange" | "type"> {
  label: string;
  onTick: (on: boolean) => void;
}

export function Tick({ label, onTick, ...props }: TickProps) {
  return (
    <label className="tick">
      <input {...props} type="checkbox" onChange={(event) => onTick(event.target.checked)} />
      {label}
    </label>
  );
}
