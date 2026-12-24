import { SelectField } from "@/shared/components";
import { WORDS } from "@/lang";
import { hasSpells, thingAt } from "@/shared/lib";
import { NumberIn } from "@/features/things/ThingsView/fields";
import type { FormProps } from "@/features/things/ThingsView/types";
import { optionsOf } from "@/features/things/ThingsView/utils";
import { ArmorLevels } from "./ArmorLevels";
import { ClassSaves } from "./ClassSaves";
import { ClassWeapon } from "./ClassWeapon";

const HIT_DICE = ["4", "6", "8", "10", "12"];

export function ClassForm(props: FormProps) {
  const { id, project, actions } = props;
  const { data } = project.editing;
  const words = WORDS.things.class;
  const { hitDie } = thingAt(data, "classes", id);
  const faces = String(hitDie ?? "");
  return (
    <>
      <SelectField label={words.hitDie} hint={words.hitDieHint} data-key="hitDie" value={faces} options={optionsOf(HIT_DICE, faces, (die) => `d${die}`)} onChange={(die) => void actions.set(id, ["hitDie"], Number(die), words.hitDie)} />
      <div className="numbers">
        <NumberIn {...props} path={["initiative"]} label={words.initiative} hint={words.initiativeHint} />
        <NumberIn {...props} path={["attackBonus"]} label={words.attackBonus} hint={words.attackBonusHint} isOptional />
        <NumberIn {...props} path={["hpPerLevel"]} label={words.hpPerLevel} isOptional />
        {hasSpells(data, id) && <NumberIn {...props} path={["mpPerLevel"]} label={words.mpPerLevel} isOptional />}
      </div>
      <ClassWeapon {...props} />
      <ArmorLevels {...props} />
      <ClassSaves {...props} />
      <p className="hint">{words.moves}</p>
    </>
  );
}
