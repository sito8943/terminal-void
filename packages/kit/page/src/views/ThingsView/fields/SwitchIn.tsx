import { Switch } from "../../../components";
import { valueAt } from "../../../lib";
import type { ThingFieldProps } from "../types";
import { rowOf } from "../utils";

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
