import { ITEMS, SHOP_ITEMS, SHOP_WEAPONS, WEAPONS, type ItemKey, type WeaponKey } from "../data";
import type { Character } from "../types";
import type { ShopOffer } from "./types";

/** What the shop sells to this character: items + weapons better than the equipped one. */
export function shopOffers(c: Character): ShopOffer[] {
  const offers: ShopOffer[] = [];
  for (const [key, price] of Object.entries(SHOP_ITEMS) as [ItemKey, number][]) {
    const item = ITEMS[key];
    offers.push({ kind: "item", key, name: item.name, detail: item.description, price });
  }
  for (const [key, price] of Object.entries(SHOP_WEAPONS) as [WeaponKey, number][]) {
    const weapon = WEAPONS[key];
    if (weapon.damage > c.weapon.damage) {
      offers.push({ kind: "weapon", key, name: weapon.name, detail: `Damage ${weapon.damage}`, price });
    }
  }
  return offers;
}
