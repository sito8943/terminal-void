import { faXmark } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { IconButton } from "@sito/ui";
import { WORDS } from "@/lang";
import { addressOf, idsOf, inGame, setShop, shopOf } from "@/shared/lib";
import { AutocompleteField, FieldGroup, Link, Note } from "@/shared/components";
import type { FormProps } from "@/features/things/ThingsView/types";
import { portraitsOf } from "@/features/things/ThingsView/utils";

const priceOf = (price: unknown): number | undefined => (typeof price === "number" ? price : undefined);

/** What a person sells: item cards with the price the game already has for them, and a menu to add one. Prices are set on the item. */
export function NpcShop({ id, project, actions }: FormProps) {
  const { data } = project.editing;
  const words = WORDS.things.npc;
  const sold = shopOf(data, id);
  const priced = idsOf(data.items).filter((item) => priceOf(inGame(data, "shopItems", item)) !== undefined);
  const addable = priced.filter((item) => !sold.includes(item));
  const name = (item: string) => actions.nameOf(item, "items");
  const change = (next: readonly string[]) => void actions.run(id, setShop(data, id, next), words.shopLabel);
  return (
    <FieldGroup label={words.shopLabel} info={words.shopInfo}>
      {priced.length === 0 && sold.length === 0 && <Note tone="error">{words.shopNoPrices}</Note>}
      {sold.length === 0 && priced.length > 0 && <p className="hint">{words.noShop}</p>}
      <div className="called">
        {sold.length > 0 && (
          <ul className="called__list">
            <li className="called__row called__head" aria-hidden="true">
              <span />
              <span className="levels__head">{words.shopHead}</span>
              <span />
            </li>
            {sold.map((item) => {
              const picture = portraitsOf(project, "items", item, actions.nameOf).find((portrait) => portrait.picture)?.picture;
              const price = priceOf(inGame(data, "shopItems", item));
              return (
                <li key={item} className="called__row">
                  <Link className="user called__enemy" href={addressOf("items", item)}>
                    <span className="user__picture" aria-hidden="true">
                      {picture ? <img src={picture} alt="" loading="lazy" /> : name(item).charAt(0).toUpperCase()}
                    </span>
                    <span className="user__name">{name(item)}</span>
                  </Link>
                  <span className="levels__head">{price === undefined ? "—" : words.shopPrice(price)}</span>
                  <IconButton size="sm" aria-label={words.shopRemove(name(item))} title={words.shopRemove(name(item))} icon={<FontAwesomeIcon icon={faXmark} />} onClick={() => change(sold.filter((one) => one !== item))} />
                </li>
              );
            })}
          </ul>
        )}
        {addable.length > 0 && (
          <AutocompleteField
            label={words.shopAdd}
            isLabelHidden
            data-key="shop.add"
            value=""
            options={[{ value: "", label: words.shopAdd }, ...addable.map((item) => ({ value: item, label: name(item) }))]}
            onChange={(item) => item && change([...sold, item])}
          />
        )}
      </div>
    </FieldGroup>
  );
}
