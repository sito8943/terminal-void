import { AutocompleteField } from "@/shared/components";
import { DiceField } from "@/features/things/components/DiceField";
import { WORDS } from "@/lang";
import { ExtraDamage } from "./ExtraDamage";
import { dealtTypesIn, idsOf, keysWith, thingAt } from "@/shared/lib";
import { NumberIn, SwitchIn } from "@/features/things/ThingsView/fields";
import type { FormProps } from "@/features/things/ThingsView/types";
import { optionsOf } from "@/features/things/ThingsView/utils";

export function WeaponForm(props: FormProps) {
  const { id, project, actions } = props;
  const { data } = project.editing;
  const words = WORDS.things.weapon;
  const dmg = WORDS.things.damageType;
  const { damage, class: user, damageType, extraDamage } = thingAt(data, "items", id);
  const classOf = (one: string) => actions.nameOf(one, "classes");
  const starters = keysWith(data, "starterWeapons", id).map(classOf).join(", ");
  return (
    <>
      <div className="numbers">
        <DiceField label={words.damage} data-key="damage" isRequired value={damage ?? ""} onCommit={(dice) => actions.set(id, ["damage"], dice, words.damage)} />
        <NumberIn {...props} path={["bonus"]} label={words.bonus} hint={words.bonusHint} isOptional />
        <NumberIn {...props} path={["crit"]} label={words.crit} hint={words.critHint} min={2} max={20} isOptional />
        <NumberIn {...props} path={["spellBonus"]} label={words.spellBonus} hint={words.spellBonusHint} isOptional />
      </div>
      {(dealtTypesIn(data).length > 0 || damageType !== undefined) && (
        <AutocompleteField label={dmg.label} data-key="damageType" value={damageType ?? ""} options={[{ value: "", label: dmg.none }, ...optionsOf(dealtTypesIn(data), damageType, (one) => actions.nameOf(one, "damageTypes"))]} onChange={(next) => void actions.set(id, ["damageType"], next || null, dmg.label)} />
      )}
      <ExtraDamage data={data} parts={extraDamage} nameOf={(type) => actions.nameOf(type, "damageTypes")} foeName={(type) => actions.nameOf(type, "enemyTypes")} dataKey="extraDamage" onChange={(next) => void actions.set(id, ["extraDamage"], next, dmg.extra)} />
      <AutocompleteField
        label={words.users}
        hint={user && words.usersHint}
        data-key="class"
        value={user ?? ""}
        options={[{ value: "", label: words.everyone }, ...optionsOf(idsOf(data.classes), user, classOf)]}
        onChange={(cls) => void actions.set(id, ["class"], cls || null, words.users)}
      />
      <SwitchIn {...props} path={["ranged"]} label={words.ranged} hint={words.rangedHint} />
      {starters && <p className="hint">{words.starters(starters)}</p>}
    </>
  );
}
