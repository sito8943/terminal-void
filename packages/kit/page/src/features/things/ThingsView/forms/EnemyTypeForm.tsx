import { FieldGroup, Link, NumberField } from "@/shared/components";
import { WORDS } from "@/lang";
import { addressOf, enemiesOfType, thingAt } from "@/shared/lib";
import { SwitchIn } from "@/features/things/ThingsView/fields";
import type { FormProps } from "@/features/things/ThingsView/types";
import { DefenseLists } from "./DefenseLists";

/** A kind of enemy: the defenses and traits its enemies share. */
export function EnemyTypeForm(props: FormProps) {
  const { id, project, actions } = props;
  const { data } = project.editing;
  const words = WORDS.things.enemyType;
  const { healing } = thingAt(data, "enemyTypes", id);
  const enemies = enemiesOfType(data, id);
  return (
    <>
      <DefenseLists {...props} table="enemyTypes" />
      <div className="numbers">
        <NumberField
          label={words.healing}
          hint={words.healingHint}
          data-key="healing"
          value={typeof healing === "number" ? healing : null}
          min={-10}
          max={10}
          isDecimal
          isRequired={false}
          invalidText={WORDS.number(-10, 10)}
          onCommit={(next) => actions.set(id, ["healing"], next, words.healing)}
        />
      </div>
      <SwitchIn {...props} path={["sleepless"]} label={words.sleepless} hint={words.sleeplessHint} />
      <FieldGroup label={words.enemies}>
        {enemies.length === 0 && <p className="hint">{words.noEnemies}</p>}
        {enemies.map((enemy) => (
          <Link key={enemy} className="link" href={addressOf("enemies", enemy)}>
            {actions.nameOf(enemy, "enemies")}
          </Link>
        ))}
      </FieldGroup>
    </>
  );
}
