import { DiceField } from "../../../components";
import { WORDS } from "../../../lang";
import { keysWith, thingAt } from "../../../lib";
import { NumberIn, SwitchIn } from "../fields";
import type { FormProps } from "../types";
import { WeaponShop } from "./WeaponShop";

export function WeaponForm(props: FormProps) {
  const { id, project, actions } = props;
  const { data } = project.editing;
  const words = WORDS.things.weapon;
  const { damage, legendary } = thingAt(data, "weapons", id);
  const classesWith = (table: string) => keysWith(data, table, id).map((one) => actions.nameOf(one, "classes")).join(", ");
  const starters = classesWith("starterWeapons");
  const winners = classesWith("legendaryWeapons");
  return (
    <>
      <div className="numbers">
        <DiceField label={words.damage} data-key="damage" isRequired value={damage ?? ""} onCommit={(dice) => actions.set(id, ["damage"], dice, words.damage)} />
        <NumberIn {...props} path={["bonus"]} label={words.bonus} hint={words.bonusHint} isOptional />
        <NumberIn {...props} path={["crit"]} label={words.crit} hint={words.critHint} min={2} max={20} isOptional />
        <NumberIn {...props} path={["spellBonus"]} label={words.spellBonus} hint={words.spellBonusHint} isOptional />
      </div>
      {!legendary && <WeaponShop {...props} />}
      <SwitchIn {...props} path={["legendary"]} label={words.legendary} hint={words.legendaryHint} />
      {starters && <p className="hint">{words.starters(starters)}</p>}
      {winners && <p className="hint">{words.winners(winners)}</p>}
    </>
  );
}
