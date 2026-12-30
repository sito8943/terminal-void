import { InfoTip, Switch } from "@/shared/components";

interface PickSwitchesProps {
  label: string;
  info?: string;
  options: readonly { value: string; label: string }[];
  picked: readonly string[];
  dataKey: string;
  onChange: (next: readonly string[]) => void;
}

/** Several of a few, each with its switch. */
export function PickSwitches({ label, info, options, picked, dataKey, onChange }: PickSwitchesProps) {
  return (
    <div className="effect__saves">
      <span className="field__head">
        <span className="field__label">{label}</span>
        {info && <InfoTip text={info} />}
      </span>
      <div className="switches">
        {options.map(({ value, label: name }) => (
          <Switch
            key={value}
            label={name}
            data-key={`${dataKey}.${value}`}
            isOn={picked.includes(value)}
            onChange={(isOn) => onChange(isOn ? [...picked, value] : picked.filter((one) => one !== value))}
          />
        ))}
      </div>
    </div>
  );
}
