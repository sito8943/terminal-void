import { SelectField } from "../../../components";
import { WORDS } from "../../../lang";
import { thingAt } from "../../../lib";
import { NumberIn, SwitchIn } from "../fields";
import type { FormProps } from "../types";
import { optionsOf } from "../utils";
import { ArmorLevels } from "./ArmorLevels";
import { ClassWeapon } from "./ClassWeapon";

const HIT_DICE = ["4", "6", "8", "10", "12"];

export function ClassForm(props: FormProps) {
  const { id, project, actions } = props;
  const { data } = project.editing;
  const words = WORDS.things.class;
  const { hitDie, caster } = thingAt(data, "classes", id);
  const faces = String(hitDie ?? "");
  return (
    <>
      <SelectField label={words.hitDie} hint={words.hitDieHint} data-key="hitDie" value={faces} options={optionsOf(HIT_DICE, faces, (die) => `d${die}`)} onChange={(die) => void actions.set(id, ["hitDie"], Number(die), words.hitDie)} />
      <div className="numbers">
        <NumberIn {...props} path={["initiative"]} label={words.initiative} hint={words.initiativeHint} />
        <NumberIn {...props} path={["attackBonus"]} label={words.attackBonus} hint={words.attackBonusHint} isOptional />
        <NumberIn {...props} path={["hpPerLevel"]} label={words.hpPerLevel} isOptional />
        {caster && <NumberIn {...props} path={["mpPerLevel"]} label={words.mpPerLevel} isOptional />}
      </div>
      <SwitchIn {...props} path={["caster"]} label={words.caster} hint={words.casterHint} />
      <ClassWeapon {...props} />
      <ArmorLevels {...props} />
      <p className="hint">{words.moves}</p>
    </>
  );
}
