import { FieldGroup, RemovableList, SelectField } from "@/shared/components";
import { WORDS } from "@/lang";
import { idsOf, setStoppedBy, skillsOf, stoppedByOf, thingAt } from "@/shared/lib";
import { NumberIn, SwitchIn } from "@/features/things/ThingsView/fields";
import type { FormProps } from "@/features/things/ThingsView/types";
import { ThingLinks } from "./UsedBy";

/** What an enemy always is, besides its numbers: whether it sleeps, its regeneration and what stops it, and its passive skills. */
export function EnemyTraits(props: FormProps) {
  const { id, project, actions } = props;
  const { data } = project.editing;
  const words = WORDS.things.enemy;
  const traits = WORDS.things.traits;
  const { type, regenerates } = thingAt(data, "enemies", id);
  const typeSleeps = type === undefined || thingAt(data, "enemyTypes", type).sleepless !== true;
  const stopped = stoppedByOf(data, id);
  const damageName = (one: string) => actions.nameOf(one, "damageTypes");
  const change = (next: readonly string[]) => void actions.run(id, setStoppedBy(data, id, next), words.stoppedBy);
  const others = idsOf(data.damageTypes).filter((one) => !stopped.includes(one));
  const passives = skillsOf(data, id).filter((skill) => thingAt(data, "skills", skill).cost === "passive");
  return (
    <>
      <FieldGroup label={traits.sleep} info={words.sleeplessHint}>
        {typeSleeps ? <SwitchIn {...props} path={["sleepless"]} label={words.sleepless} /> : <p className="hint">{traits.typeSleepless(actions.nameOf(type ?? "", "enemyTypes"))}</p>}
      </FieldGroup>
      <FieldGroup label={traits.regeneration} info={traits.regenerationInfo}>
        <div className="numbers">
          <NumberIn {...props} path={["regenerates"]} label={words.regenerates} min={0} isOptional />
        </div>
        {(regenerates !== undefined || stopped.length > 0) && (
          <>
            <p className="hint">{words.stoppedBy}</p>
            <RemovableList items={stopped.map((one) => ({ id: one, name: damageName(one) }))} removeLabel={words.unstop} onRemove={(one) => change(stopped.filter((kept) => kept !== one))} />
            {others.length > 0 && <SelectField label={words.stoppedByAdd} isLabelHidden data-key="stoppedBy" value="" options={[{ value: "", label: words.stoppedByAdd }, ...others.map((one) => ({ value: one, label: damageName(one) }))]} onChange={(one) => one && change([...stopped, one])} />}
          </>
        )}
      </FieldGroup>
      <FieldGroup label={traits.passives} info={traits.passivesInfo}>
        {passives.length === 0 && <p className="hint">{traits.noPassives}</p>}
        <ThingLinks groups={[{ label: "", table: "skills", ids: passives }]} project={project} actions={actions} />
      </FieldGroup>
    </>
  );
}
