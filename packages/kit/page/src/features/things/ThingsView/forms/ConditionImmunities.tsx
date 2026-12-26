import { FieldGroup, Switch } from "@/shared/components";
import { WORDS } from "@/lang";
import { conditionsIn, thingAt } from "@/shared/lib";
import { conditionLabel } from "@/features/things/ThingsView/utils";
import type { FormProps } from "@/features/things/ThingsView/types";

/** The conditions a race's heroes or an enemy never get, one switch each. */
export function ConditionImmunities({ table, id, project, actions }: FormProps & { table: "races" | "enemies" }) {
  const label = WORDS.things.race.immuneTo;
  const immune: readonly string[] = thingAt(project.editing.data, table, id).conditionImmunities ?? [];
  const set = (condition: string, next: boolean) => {
    const all = [...immune.filter((one) => one !== condition), ...(next ? [condition] : [])];
    return actions.set(id, ["conditionImmunities"], all.length > 0 ? all : null, label);
  };
  return (
    <FieldGroup label={label}>
      <div className="switches">
        {conditionsIn(project.editing.data).map((condition) => (
          <Switch key={condition} label={conditionLabel(project.editing.data, condition, actions.nameOf)} data-key={`conditionImmunities.${condition}`} isOn={immune.includes(condition)} onChange={(next) => void set(condition, next)} />
        ))}
      </div>
    </FieldGroup>
  );
}
