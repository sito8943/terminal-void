import { SHOP_ITEMS, SHOP_WEAPONS, WEAPONS, type ItemKey, type WeaponKey } from "../data";
import { diceAverage } from "../dice";
import type { Character } from "../types";
import type { ShopOffer } from "./types";

/** What the shop sells to this character: items + weapons with a better average than the equipped one. */
export function shopOffers(c: Character): ShopOffer[] {
  const offers: ShopOffer[] = [];
  for (const [key, price] of Object.entries(SHOP_ITEMS) as [ItemKey, number][]) {
    offers.push({ kind: "item", key, price });
  }
  for (const [key, price] of Object.entries(SHOP_WEAPONS) as [WeaponKey, number][]) {
    const { damage } = WEAPONS[key];
    if (diceAverage(damage) > diceAverage(c.weapon.damage)) offers.push({ kind: "weapon", key, damage, price });
  }
  return offers;
}
