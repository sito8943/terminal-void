import { SHOP_ITEMS, SHOP_WEAPONS, WEAPONS, type ItemKey, type WeaponKey } from "../data";
import type { Character } from "../types";
import type { ShopOffer } from "./types";

/** What the shop sells to this character: items + weapons for its class that cost more than the equipped one. */
export function shopOffers(c: Character): ShopOffer[] {
  const offers: ShopOffer[] = [];
  const equippedPrice = SHOP_WEAPONS[c.weapon.id as WeaponKey]?.price ?? 0;
  for (const [key, price] of Object.entries(SHOP_ITEMS) as [ItemKey, number][]) {
    offers.push({ kind: "item", key, price });
  }
  for (const key of Object.keys(SHOP_WEAPONS) as WeaponKey[]) {
    const sale = SHOP_WEAPONS[key];
    if (!sale || sale.price <= equippedPrice || (sale.class && sale.class !== c.stats.id)) continue;
    offers.push({ kind: "weapon", key, weapon: WEAPONS[key], price: sale.price });
  }
  return offers;
}
