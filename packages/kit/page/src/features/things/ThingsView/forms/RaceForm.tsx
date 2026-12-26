import { FieldGroup, NumberField } from "@/shared/components";
import { WORDS } from "@/lang";
import { idsOf, thingAt } from "@/shared/lib";
import { NumberIn } from "@/features/things/ThingsView/fields";
import type { PartProps } from "@/features/things/ThingsView/types";
import { partShown } from "@/features/things/ThingsView/utils";
import { StatScores } from "./StatScores";
import { DefenseLists } from "./DefenseLists";
import { ConditionImmunities } from "./ConditionImmunities";
import { DefaultSwitch } from "./DefaultSwitch";

/** What a race adds, what damage types do to it (only in games that have them) and how well healing works on it. */

export function RaceForm({ part, ...props }: PartProps) {
  const words = WORDS.things.race;
  const shows = partShown(part);
  const overview = shows("overview") && <DefaultSwitch {...props} />;
  if (!shows("bonuses")) return overview || null;
  const { id, project, actions } = props;
  const { data } = project.editing;
  const { healing } = thingAt(data, "races", id);
  return (
    <>
      {overview}
      <div className="numbers">
        <NumberIn {...props} path={["hpPerLevel"]} label={words.hpPerLevel} isOptional />
        <NumberIn {...props} path={["mpPerLevel"]} label={words.mpPerLevel} hint={words.mpPerLevelHint} isOptional />
        <NumberIn {...props} path={["initiative"]} label={words.initiative} hint={words.initiativeHint} isOptional />
        <NumberIn {...props} path={["armor"]} label={words.armor} hint={words.armorHint} isOptional />
        <NumberIn {...props} path={["attackBonus"]} label={words.attackBonus} hint={words.attackBonusHint} isOptional />
        <NumberField
          label={WORDS.things.enemyType.healing}
          data-key="healing"
          value={typeof healing === "number" ? healing : null}
          min={0.1}
          max={10}
          isDecimal
          isRequired={false}
          invalidText={WORDS.number(0.1, 10)}
          onCommit={(next) => actions.set(id, ["healing"], next, WORDS.things.enemyType.healing)}
        />
      </div>
      <p className="hint">{words.empty}</p>
      <StatScores {...props} table="races" />
      <ConditionImmunities {...props} table="races" />
      {idsOf(data.damageTypes).length > 0 && (
        <FieldGroup label={WORDS.things.enemy.defenses}>
          <DefenseLists {...props} table="races" />
        </FieldGroup>
      )}
    </>
  );
}
