import { SelectField } from "../../../components";
import { inGame, setInGame } from "../../../lib";
import type { FormProps } from "../types";
import { optionsOf } from "../utils";

interface ClassWeaponProps extends FormProps {
  table: "starterWeapons" | "legendaryWeapons";
  label: string;
  /** The weapons to choose from. */
  weapons: readonly string[];
  /** What to say for no weapon. */
  none: string;
  /** Once it has one, it can only be changed for another. */
  isRequired?: boolean;
}

export function ClassWeapon({ id, project, actions, table, label, weapons, none, isRequired = false }: ClassWeaponProps) {
  const { data } = project.editing;
  const own = inGame(data, table, id);
  const value = typeof own === "string" ? own : "";
  return (
    <SelectField
      label={label}
      data-key={table}
      value={value}
      options={[...(isRequired && value ? [] : [{ value: "", label: none }]), ...optionsOf(weapons, own, (weapon) => actions.nameOf(weapon, "weapons"))]}
      onChange={(weapon) => void actions.run(id, setInGame(data, [table, id], weapon || null), label)}
    />
  );
}
