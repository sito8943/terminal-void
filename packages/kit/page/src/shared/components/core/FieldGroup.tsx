import { useId, type ReactNode } from "react";

/** Fields that say the same thing, like a name in each language, or a list with its own label. */
export function FieldGroup({ label, children }: { label: string; children: ReactNode }) {
  const id = useId();
  return (
    <div className="field-group" role="group" aria-labelledby={id}>
      <h3 id={id} className="field-group__label">
        {label}
      </h3>
      {children}
    </div>
  );
}
