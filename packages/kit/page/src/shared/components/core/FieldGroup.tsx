import { useId, type ReactNode } from "react";
import { InfoTip } from "./InfoTip";

/** Fields that say the same thing, like a name in each language, or a list with its own label. */
export function FieldGroup({ label, info, children }: { label: string; info?: string; children: ReactNode }) {
  const id = useId();
  return (
    <div className="field-group" role="group" aria-labelledby={id}>
      <span className="field__head">
        <h3 id={id} className="field-group__label">
          {label}
        </h3>
        {info && <InfoTip text={info} />}
      </span>
      {children}
    </div>
  );
}
