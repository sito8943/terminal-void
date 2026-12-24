import { Switch } from "@/shared/components";
import { valueAt } from "@/shared/lib";
import type { ThingFieldProps } from "@/features/things/ThingsView/types";
import { rowOf } from "@/features/things/ThingsView/utils";

/** Off is not written in the file. */
export function SwitchIn({ id, project, actions, path, label, hint }: ThingFieldProps) {
  const isOn = valueAt(rowOf(project, actions.table, id), path) === true;
  return (
    <div>
      <Switch label={label} data-key={path.join(".")} isOn={isOn} onChange={(next) => void actions.set(id, path, next || null, label)} />
      {hint && <p className="hint">{hint}</p>}
    </div>
  );
}
