import { WORDS } from "@/lang";
import { droppersOf, dropsOf, inGame, percentOf, thingAt } from "@/shared/lib";
import type { PartProps } from "@/features/things/ThingsView/types";
import { ItemPrice } from "./ItemPrice";
import { PotionForm } from "./PotionForm";
import { ThrowableForm } from "./ThrowableForm";
import { ThingLinks } from "./UsedBy";
import { WeaponForm } from "./WeaponForm";
import { partShown } from "@/features/things/ThingsView/utils";

/** What every item has, and what goes with its type. */
export function ItemForm({ part, ...props }: PartProps) {
  const { id, project, actions } = props;
  const shows = partShown(part);
  const { data } = project.editing;
  const words = WORDS.things.item;
  const { type } = thingAt(data, "items", id);
  const droppers = droppersOf(data, id).flatMap((enemy) => dropsOf(data, enemy).filter(({ item }) => item === id).map(({ chance }) => ({ enemy, chance })));
  return (
    <>
      {shows("overview") && type === "weapon" && <WeaponForm {...props} />}
      {shows("overview") && type === "throwable" && <ThrowableForm {...props} />}
      {shows("overview") && type === "potion" && <PotionForm {...props} />}
      {shows("shop") && <ItemPrice {...props} table="shopItems" label={words.price} hint={words.priceHint} />}
      {shows("shop") && type === "weapon" && inGame(data, "shopItems", id) === undefined && <ItemPrice {...props} table="sellValues" label={WORDS.things.weapon.worth} hint={WORDS.things.weapon.worthHint} />}
      {shows("drops") && droppers.length === 0 && <p className="hint">{words.noDroppers}</p>}
      {shows("drops") && (
        <ThingLinks
          groups={[{ label: "", table: "enemies", ids: [...new Set(droppers.map(({ enemy }) => enemy))], detailOf: (enemy) => words.chance(droppers.filter((one) => one.enemy === enemy).map(({ chance }) => `${percentOf(chance)}%`).join(", ")) }]}
          project={project}
          actions={actions}
        />
      )}
    </>
  );
}
