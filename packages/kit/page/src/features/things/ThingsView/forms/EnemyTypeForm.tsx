import { NumberField } from "@/shared/components";
import { WORDS } from "@/lang";
import { enemiesOfType, thingAt } from "@/shared/lib";
import { NumberIn, SwitchIn } from "@/features/things/ThingsView/fields";
import type { FormProps } from "@/features/things/ThingsView/types";
import { partShown } from "@/features/things/ThingsView/utils";
import { DefenseLists } from "./DefenseLists";
import { ThingLinks } from "./UsedBy";

/** A kind of enemy: the defenses and traits its enemies share, and those enemies. In its page, each part is a tab. */
export function EnemyTypeForm({ part, ...props }: FormProps & { part?: string }) {
  const { id, project, actions } = props;
  const { data } = project.editing;
  const words = WORDS.things.enemyType;
  const shows = partShown(part);
  const { healing } = thingAt(data, "enemyTypes", id);
  const enemies = enemiesOfType(data, id);
  return (
    <>
      {shows("overview") && (
        <>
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
              invalidText={WORDS.decimal(-10, 10)}
              onCommit={(next) => actions.set(id, ["healing"], next, words.healing)}
            />
            <NumberIn {...props} path={["regeneratesMp"]} label={words.regeneratesMp} hint={words.regeneratesMpHint} min={0.01} max={1} isDecimal isOptional />
          </div>
          <SwitchIn {...props} path={["sleepless"]} label={words.sleepless} hint={words.sleeplessHint} />
        </>
      )}
      {shows("defenses") && <DefenseLists {...props} table="enemyTypes" />}
      {shows("enemies") && (
        <>
          {enemies.length === 0 && <p className="hint">{words.noEnemies}</p>}
          <ThingLinks groups={[{ label: words.enemies, table: "enemies", ids: enemies }]} project={project} actions={actions} />
        </>
      )}
    </>
  );
}
