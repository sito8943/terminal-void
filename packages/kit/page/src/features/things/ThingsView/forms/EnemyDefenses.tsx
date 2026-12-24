import { FieldGroup, RemovableList, SelectField } from "@/shared/components";
import { WORDS } from "@/lang";
import { idsOf, setStoppedBy, stoppedByOf, thingAt } from "@/shared/lib";
import type { FormProps } from "@/features/things/ThingsView/types";
import { optionsOf } from "@/features/things/ThingsView/utils";
import { DefenseLists } from "./DefenseLists";

/** An enemy's type, its own defenses on top of its type's, and what its attack and its regeneration have to do with damage types. */
export function EnemyDefenses(props: FormProps) {
  const { id, project, actions } = props;
  const { data } = project.editing;
  const words = WORDS.things.enemy;
  const { type, attack, regenerates } = thingAt(data, "enemies", id);
  const types = idsOf(data.damageTypes);
  const enemyTypes = idsOf(data.enemyTypes);
  const stopped = stoppedByOf(data, id);
  const nameOf = (one: string) => actions.nameOf(one, "damageTypes");
  const change = (next: readonly string[]) => void actions.run(id, setStoppedBy(data, id, next), words.stoppedBy);
  const others = types.filter((one) => !stopped.includes(one));
  return (
    <>
      {(enemyTypes.length > 0 || type !== undefined) && (
        <SelectField label={words.type} data-key="type" value={type ?? ""} options={[{ value: "", label: words.noType }, ...optionsOf(enemyTypes, type, (one) => actions.nameOf(one, "enemyTypes"))]} onChange={(next) => void actions.set(id, ["type"], next || null, words.type)} />
      )}
      {(types.length > 0 || attack?.damageType !== undefined) && (
        <SelectField
          label={words.attackType}
          data-key="attack.damageType"
          value={attack?.damageType ?? ""}
          options={[{ value: "", label: words.noAttackType }, ...optionsOf(types, attack?.damageType, nameOf)]}
          onChange={(next) => void actions.set(id, ["attack", "damageType"], next || null, words.attackType)}
        />
      )}
      <FieldGroup label={words.defenses}>
        <p className="hint">{words.defensesHint}</p>
        <DefenseLists {...props} table="enemies" />
      </FieldGroup>
      {(regenerates !== undefined || stopped.length > 0) && types.length > 0 && (
        <FieldGroup label={words.stoppedBy}>
          <p className="hint">{words.stoppedByHint}</p>
          <RemovableList items={stopped.map((one) => ({ id: one, name: nameOf(one) }))} removeLabel={words.unstop} onRemove={(one) => change(stopped.filter((kept) => kept !== one))} />
          {others.length > 0 && <SelectField label={words.stoppedByAdd} isLabelHidden data-key="stoppedBy" value="" options={[{ value: "", label: words.stoppedByAdd }, ...others.map((one) => ({ value: one, label: nameOf(one) }))]} onChange={(one) => one && change([...stopped, one])} />}
        </FieldGroup>
      )}
    </>
  );
}
