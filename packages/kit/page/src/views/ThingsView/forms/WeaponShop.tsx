import { FieldGroup, NumberField, SelectField } from "../../../components";
import { WORDS } from "../../../lang";
import { idsOf, inGame, keysWith, sellTo, setInGame } from "../../../lib";
import type { FormProps } from "../types";
import { optionsOf } from "../utils";

const amount = (value: unknown): number | null => (typeof value === "number" ? value : null);

/** Who the shop sells a weapon to and for how much, or what a starter weapon is worth there. */
export function WeaponShop({ id, project, actions }: FormProps) {
  const { data } = project.editing;
  const words = WORDS.things.weapon;
  const buyer = inGame(data, "shopWeapons", id, "class");
  const isSold = buyer !== undefined;
  return (
    <FieldGroup label={words.shop}>
      <SelectField
        label={words.buyer}
        data-key="buyer"
        value={typeof buyer === "string" ? buyer : ""}
        options={[{ value: "", label: words.notSold }, ...optionsOf(idsOf(data.classes), buyer, (one) => actions.nameOf(one, "classes"))]}
        onChange={(cls) => void actions.run(id, sellTo(data, id, cls || null), words.buyer)}
      />
      {isSold && (
        <NumberField
          label={words.price}
          data-key="price"
          value={amount(inGame(data, "shopWeapons", id, "price"))}
          min={0}
          isRequired
          invalidText={WORDS.number(0, undefined)}
          onCommit={(price) => actions.run(id, setInGame(data, ["shopWeapons", id, "price"], price), words.price)}
        />
      )}
      {!isSold && keysWith(data, "starterWeapons", id).length > 0 && (
        <NumberField
          label={words.worth}
          hint={words.worthHint}
          data-key="worth"
          value={amount(inGame(data, "starterWeaponValues", id))}
          min={0}
          invalidText={WORDS.number(0, undefined)}
          onCommit={(worth) => actions.run(id, setInGame(data, ["starterWeaponValues", id], worth), words.worth)}
        />
      )}
    </FieldGroup>
  );
}
