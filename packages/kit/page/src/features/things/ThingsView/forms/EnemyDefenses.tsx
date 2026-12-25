import { FieldGroup, SelectField } from "@/shared/components";
import { WORDS } from "@/lang";
import { idsOf, thingAt } from "@/shared/lib";
import type { FormProps } from "@/features/things/ThingsView/types";
import { optionsOf } from "@/features/things/ThingsView/utils";
import { DefenseLists } from "./DefenseLists";

/** An enemy's type, and its own defenses on top of its type's. */
export function EnemyDefenses(props: FormProps) {
  const { id, project, actions } = props;
  const { data } = project.editing;
  const words = WORDS.things.enemy;
  const { type } = thingAt(data, "enemies", id);
  const enemyTypes = idsOf(data.enemyTypes);
  return (
    <>
      {(enemyTypes.length > 0 || type !== undefined) && (
        <SelectField label={words.type} data-key="type" value={type ?? ""} options={[{ value: "", label: words.noType }, ...optionsOf(enemyTypes, type, (one) => actions.nameOf(one, "enemyTypes"))]} onChange={(next) => void actions.set(id, ["type"], next || null, words.type)} />
      )}
      <FieldGroup label={words.defenses}>
        <p className="hint">{words.defensesHint}</p>
        <DefenseLists {...props} table="enemies" />
      </FieldGroup>
    </>
  );
}
