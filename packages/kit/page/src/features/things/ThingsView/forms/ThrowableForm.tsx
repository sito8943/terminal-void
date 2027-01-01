import { AutocompleteField } from "@/shared/components";
import { DiceField } from "@/features/things/components/DiceField";
import { WORDS } from "@/lang";
import { ExtraDamage } from "./ExtraDamage";
import { dealtTypesIn, thingAt } from "@/shared/lib";
import type { FormProps } from "@/features/things/ThingsView/types";
import { optionsOf } from "@/features/things/ThingsView/utils";

/** What is thrown at an enemy in battle: its dice and, if the game has damage types, which one. */
export function ThrowableForm({ id, project, actions }: FormProps) {
  const { data } = project.editing;
  const words = WORDS.things.throwable;
  const dmg = WORDS.things.damageType;
  const { damage, damageType, extraDamage } = thingAt(data, "items", id);
  return (
    <>
      <DiceField label={words.damage} data-key="damage" isRequired value={damage ?? ""} onCommit={(dice) => actions.set(id, ["damage"], dice, words.damage)} />
      <p className="hint">{words.damageHint}</p>
      {(dealtTypesIn(data).length > 0 || damageType !== undefined) && (
        <AutocompleteField label={dmg.label} data-key="damageType" value={damageType ?? ""} options={[{ value: "", label: dmg.none }, ...optionsOf(dealtTypesIn(data), damageType, (one) => actions.nameOf(one, "damageTypes"))]} onChange={(next) => void actions.set(id, ["damageType"], next || null, dmg.label)} />
      )}
      <ExtraDamage data={data} parts={extraDamage} nameOf={(type) => actions.nameOf(type, "damageTypes")} foeName={(type) => actions.nameOf(type, "enemyTypes")} dataKey="extraDamage" onChange={(next) => void actions.set(id, ["extraDamage"], next, dmg.extra)} />
    </>
  );
}
