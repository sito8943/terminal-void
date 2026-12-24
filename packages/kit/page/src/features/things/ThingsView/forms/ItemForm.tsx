import { Link } from "@/shared/components";
import { WORDS } from "@/lang";
import { addressOf, droppersOf, dropsOf, inGame, percentOf, thingAt } from "@/shared/lib";
import type { PartProps } from "@/features/things/ThingsView/types";
import { ItemPrice } from "./ItemPrice";
import { PotionForm } from "./PotionForm";
import { ThrowableForm } from "./ThrowableForm";
import { WeaponForm } from "./WeaponForm";
import { partShown } from "@/features/things/ThingsView/utils";

/** What every item has, and what goes with its type. */
export function ItemForm({ part, ...props }: PartProps) {
  const { id, project, actions } = props;
  const shows = partShown(part);
  const { data } = project.editing;
  const words = WORDS.things.item;
  const { type } = thingAt(data, "items", id);
  const droppers = droppersOf(data, id).flatMap((enemy) => dropsOf(data, enemy).filter(({ item }) => item === id).map(({ chance }, i) => ({ enemy, chance, key: `${enemy} ${i}` })));
  return (
    <>
      {shows("overview") && type === "weapon" && <WeaponForm {...props} />}
      {shows("overview") && type === "throwable" && <ThrowableForm {...props} />}
      {shows("overview") && type === "potion" && <PotionForm {...props} />}
      {shows("shop") && <ItemPrice {...props} table="shopItems" label={words.price} hint={words.priceHint} />}
      {shows("shop") && type === "weapon" && inGame(data, "shopItems", id) === undefined && <ItemPrice {...props} table="sellValues" label={WORDS.things.weapon.worth} hint={WORDS.things.weapon.worthHint} />}
      {shows("drops") && droppers.length === 0 && <p className="hint">{words.noDroppers}</p>}
      {shows("drops") && droppers.map(({ enemy, chance, key }) => (
        <Link key={key} className="link" href={addressOf("enemies", enemy)}>
          {words.droppedBy(actions.nameOf(enemy, "enemies"), percentOf(chance))}
        </Link>
      ))}
    </>
  );
}
