import { AutocompleteField, SelectField } from "@/shared/components";
import { WORDS } from "@/lang";
import { idsOf, thingAt } from "@/shared/lib";
import { NumberIn } from "@/features/things/ThingsView/fields";
import type { PartProps } from "@/features/things/ThingsView/types";
import { optionsOf, partShown } from "@/features/things/ThingsView/utils";
import { StatScores } from "./StatScores";
import { ArmorLevels } from "./ArmorLevels";
import { ClassSaves } from "./ClassSaves";
import { ClassWeapon } from "./ClassWeapon";
import { ClassMoves } from "./ClassMoves";
import { StartingItems } from "./StartingItems";
import { CheckLevels } from "./CheckLevels";

const HIT_DICE = ["4", "6", "8", "10", "12"];

export function ClassForm({ part, ...props }: PartProps) {
  const { id, project, actions } = props;
  const shows = partShown(part);
  const { data } = project.editing;
  const words = WORDS.things.class;
  const { hitDie, mainStat } = thingAt(data, "classes", id);
  const stats = idsOf(data.stats);
  const faces = String(hitDie ?? "");
  return (
    <>
      {shows("overview") && (
        <>
          {(stats.length > 0 || mainStat !== undefined) && (
            <AutocompleteField
              label={words.mainStat}
              hint={words.mainStatHint}
              data-key="mainStat"
              value={mainStat ?? ""}
              options={[...(mainStat === undefined ? [{ value: "", label: words.choose }] : []), ...optionsOf(stats, mainStat, (stat) => actions.nameOf(stat, "stats"))]}
              onChange={(stat) => void actions.set(id, ["mainStat"], stat || null, words.mainStat)}
            />
          )}
          <SelectField label={words.hitDie} hint={words.hitDieHint} data-key="hitDie" value={faces} options={optionsOf(HIT_DICE, faces, (die) => `d${die}`)} onChange={(die) => void actions.set(id, ["hitDie"], Number(die), words.hitDie)} />
          <div className="numbers">
            <NumberIn {...props} path={["initiative"]} label={words.initiative} hint={words.initiativeHint} isOptional />
            <NumberIn {...props} path={["attackBonus"]} label={words.attackBonus} hint={words.attackBonusHint} isOptional />
            <NumberIn {...props} path={["hpPerLevel"]} label={words.hpPerLevel} isOptional />
          </div>
          <StatScores {...props} table="classes" />
          <CheckLevels {...props} table="classes" />
        </>
      )}
      {shows("weapon") && (
        <>
          <ClassWeapon {...props} />
          <StartingItems {...props} table="classes" />
        </>
      )}
      {shows("armor") && <ArmorLevels {...props} />}
      {shows("saves") && <ClassSaves {...props} />}
      {shows("skills") && <ClassMoves {...props} table="skills" />}
      {shows("spells") && <ClassMoves {...props} table="spells" />}
    </>
  );
}
