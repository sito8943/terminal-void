import type { ComponentPropsWithRef } from "react";
import { InfoTip } from "./InfoTip";

interface SwitchProps extends Omit<ComponentPropsWithRef<"button">, "className" | "children" | "type" | "role" | "onChange" | "onClick"> {
  label: string;
  /** A tip beside the label. */
  info?: string;
  isOn: boolean;
  onChange: (isOn: boolean) => void;
}

/** On or off, and it counts at once. Its label can be pressed too. */
export function Switch({ label, info, isOn, onChange, ...button }: SwitchProps) {
  return (
    <label className="switch">
      <button {...button} type="button" role="switch" aria-checked={isOn} className="switch__track" onClick={() => onChange(!isOn)}>
        <span className="switch__thumb" />
      </button>
      {label}
      {info && <InfoTip text={info} />}
    </label>
  );
}
