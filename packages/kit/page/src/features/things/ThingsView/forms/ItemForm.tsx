import { Link } from "@/shared/components";
import { WORDS } from "@/lang";
import { addressOf, droppersOf, dropsOf, inGame, percentOf, thingAt } from "@/shared/lib";
import type { FormProps } from "@/features/things/ThingsView/types";
import { ItemPrice } from "./ItemPrice";
import { PotionForm } from "./PotionForm";
import { ThrowableForm } from "./ThrowableForm";
import { WeaponForm } from "./WeaponForm";

/** What every item has, and what goes with its type. */
export function ItemForm(props: FormProps) {
  const { id, project, actions } = props;
  const { data } = project.editing;
  const words = WORDS.things.item;
  const { type } = thingAt(data, "items", id);
  const droppers = droppersOf(data, id).flatMap((enemy) => dropsOf(data, enemy).filter(({ item }) => item === id).map(({ chance }, i) => ({ enemy, chance, key: `${enemy} ${i}` })));
  return (
    <>
      {type === "weapon" && <WeaponForm {...props} />}
      {type === "throwable" && <ThrowableForm {...props} />}
      {type === "potion" && <PotionForm {...props} />}
      <ItemPrice {...props} table="shopItems" label={words.price} hint={words.priceHint} />
      {type === "weapon" && inGame(data, "shopItems", id) === undefined && <ItemPrice {...props} table="sellValues" label={WORDS.things.weapon.worth} hint={WORDS.things.weapon.worthHint} />}
      {droppers.map(({ enemy, chance, key }) => (
        <Link key={key} className="link" href={addressOf("enemies", enemy)}>
          {words.droppedBy(actions.nameOf(enemy, "enemies"), percentOf(chance))}
        </Link>
      ))}
    </>
  );
}
