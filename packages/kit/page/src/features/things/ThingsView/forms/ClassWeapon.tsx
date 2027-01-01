import { AutocompleteField } from "@/shared/components";
import { WORDS } from "@/lang";
import { inGame, itemsOf, setInGame, thingAt } from "@/shared/lib";
import type { FormProps } from "@/features/things/ThingsView/types";
import { optionsOf } from "@/features/things/ThingsView/utils";

/** The weapon new heroes of a class hold: one that the class can use. Once it has one, it can only be changed for another. */
export function ClassWeapon({ id, project, actions }: FormProps) {
  const { data } = project.editing;
  const words = WORDS.things.class;
  const own = inGame(data, "starterWeapons", id);
  const value = typeof own === "string" ? own : "";
  const weapons = itemsOf(data, "weapon").filter((weapon) => [undefined, id].includes(thingAt(data, "items", weapon).class));
  return (
    <AutocompleteField
      label={words.starter}
      data-key="starterWeapons"
      value={value}
      options={[...(value ? [] : [{ value: "", label: words.choose }]), ...optionsOf(weapons, own, (weapon) => actions.nameOf(weapon, "items"))]}
      onChange={(weapon) => weapon && void actions.run(id, setInGame(data, ["starterWeapons", id], weapon), words.starter)}
    />
  );
}
