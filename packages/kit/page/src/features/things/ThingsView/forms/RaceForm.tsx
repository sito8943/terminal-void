import { WORDS } from "@/lang";
import { NumberIn } from "@/features/things/ThingsView/fields";
import type { FormProps } from "@/features/things/ThingsView/types";

export function RaceForm(props: FormProps) {
  const words = WORDS.things.race;
  return (
    <>
      <div className="numbers">
        <NumberIn {...props} path={["hpPerLevel"]} label={words.hpPerLevel} isOptional />
        <NumberIn {...props} path={["mpPerLevel"]} label={words.mpPerLevel} hint={words.mpPerLevelHint} isOptional />
        <NumberIn {...props} path={["initiative"]} label={words.initiative} hint={words.initiativeHint} isOptional />
        <NumberIn {...props} path={["armor"]} label={words.armor} hint={words.armorHint} isOptional />
        <NumberIn {...props} path={["attackBonus"]} label={words.attackBonus} hint={words.attackBonusHint} isOptional />
      </div>
      <p className="hint">{words.empty}</p>
    </>
  );
}
