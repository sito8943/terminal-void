import { FieldGroup, NumberField } from "@/shared/components";
import { WORDS } from "@/lang";
import { idsOf, thingAt } from "@/shared/lib";
import { NumberIn, SwitchIn } from "@/features/things/ThingsView/fields";
import type { PartProps } from "@/features/things/ThingsView/types";
import { partShown } from "@/features/things/ThingsView/utils";
import { StatScores } from "./StatScores";
import { DefenseLists } from "./DefenseLists";
import { ConditionImmunities } from "./ConditionImmunities";
import { DefaultSwitch } from "./DefaultSwitch";
import { PlayableSwitch } from "./PlayableSwitch";
import { RaceGenders } from "./RaceGenders";
import { RaceSubraces } from "./RaceSubraces";
import { StartingItems } from "./StartingItems";
import { CheckLevels } from "./CheckLevels";

/** What a race adds, what damage types do to it (only in games that have them) and how well healing works on it. */

export function RaceForm({ part, ...props }: PartProps) {
  const words = WORDS.things.race;
  const shows = partShown(part);
  const overview = shows("overview") && (
    <>
      <PlayableSwitch {...props} />
      <DefaultSwitch {...props} />
    </>
  );
  const genders = shows("genders") && <RaceGenders {...props} />;
  const subraces = shows("subraces") && <RaceSubraces {...props} />;
  const { id, project, actions } = props;
  const { data } = project.editing;
  const { healing, mpRegen } = thingAt(data, "races", id);
  // Its stats, its numbers, and what it shrugs off: a tab each in its page.
  const stats = shows("stats") && <StatScores {...props} table="races" />;
  const defenses = shows("defenses") && (
    <>
      <div className="numbers">
        <NumberIn {...props} path={["spellSaves"]} label={words.spellSaves} hint={words.spellSavesHint} isOptional />
      </div>
      <SwitchIn {...props} path={["magicResistance"]} label={words.magicResistance} hint={words.magicResistanceHint} />
      <ConditionImmunities {...props} table="races" />
      {idsOf(data.damageTypes).length > 0 && (
        <FieldGroup label={WORDS.things.enemy.defenses}>
          <DefenseLists {...props} table="races" />
        </FieldGroup>
      )}
    </>
  );
  const items = shows("items") && <StartingItems {...props} table="races" />;
  if (!shows("bonuses")) return overview || genders || subraces || stats || defenses || items || null;
  return (
    <>
      {overview}
      {subraces}
      {genders}
      {stats}
      <div className="numbers">
        {/* Each per level next to how much of any it gets, then what it gets back each turn: two by two. */}
        <NumberIn {...props} path={["hpPerLevel"]} label={words.hpPerLevel} isOptional />
        <NumberField
          label={words.healing}
          data-key="healing"
          value={typeof healing === "number" ? healing : null}
          min={0.01}
          max={10}
          isDecimal
          isRequired={false}
          invalidText={WORDS.decimal(0.01, 10)}
          hint={words.healingHint}
          onCommit={(next) => actions.set(id, ["healing"], next, words.healing)}
        />
        <NumberIn {...props} path={["mpPerLevel"]} label={words.mpPerLevel} hint={words.mpPerLevelHint} isOptional />
        <NumberField
          label={words.mpRegen}
          data-key="mpRegen"
          value={typeof mpRegen === "number" ? mpRegen : null}
          min={0}
          max={10}
          isDecimal
          isRequired={false}
          hint={words.mpRegenHint}
          invalidText={WORDS.decimal(0, 10)}
          onCommit={(next) => actions.set(id, ["mpRegen"], next, words.mpRegen)}
        />
        <NumberIn {...props} path={["regeneratesHp"]} label={words.regeneratesHp} hint={words.regeneratesHpHint} min={0.01} max={1} isDecimal isOptional />
        <NumberIn {...props} path={["regeneratesMp"]} label={words.regeneratesMp} hint={words.regeneratesMpHint} min={0.01} max={1} isDecimal isOptional />
        <NumberIn {...props} path={["initiative"]} label={words.initiative} hint={words.initiativeHint} isOptional />
        <NumberIn {...props} path={["armor"]} label={words.armor} hint={words.armorHint} isOptional />
        <NumberIn {...props} path={["attackBonus"]} label={words.attackBonus} hint={words.attackBonusHint} isOptional />
      </div>
      <p className="hint">{words.empty}</p>
      <CheckLevels {...props} table="races" />
      {defenses}
      {items}
    </>
  );
}
