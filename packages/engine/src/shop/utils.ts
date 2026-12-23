import { SELL_SHARE, SHOP_ITEMS, SHOP_WEAPONS, STARTER_WEAPON_VALUES, WEAPONS, type ItemKey, type WeaponKey } from "../data";
import type { Character, Weapon } from "../types";
import type { ShopOffer } from "./types";

/** What the shop sells to this character: items + weapons of its class, none cheaper than the best one it owns. */
export function shopOffers(c: Character): ShopOffer[] {
  const offers: ShopOffer[] = [];
  const weapons = [c.weapon, ...c.spareWeapons];
  const owned = weapons.map((w) => w.id);
  const bestPrice = Math.max(...owned.map((id) => SHOP_WEAPONS[id as WeaponKey]?.price ?? 0));
  for (const [key, price] of Object.entries(SHOP_ITEMS) as [ItemKey, number][]) {
    offers.push({ kind: "item", key, price });
  }
  // Nothing here beats a legendary weapon.
  if (weapons.some((w) => w.legendary)) return offers;
  for (const key of Object.keys(SHOP_WEAPONS) as WeaponKey[]) {
    const sale = SHOP_WEAPONS[key];
    if (!sale || owned.includes(key) || sale.class !== c.stats.id) continue;
    // Same price is fine: older saves may have a mage with a war hammer, who can still get a void staff.
    if (sale.price < bestPrice) continue;
    offers.push({ kind: "weapon", key, weapon: WEAPONS[key], price: sale.price });
  }
  return offers;
}

/** Gold the shop pays for a weapon, or null if it doesn't want it. */
export function sellPrice(weapon: Weapon): number | null {
  const key = weapon.id as WeaponKey;
  const value = SHOP_WEAPONS[key]?.price ?? STARTER_WEAPON_VALUES[key];
  return value ? Math.floor(value * SELL_SHARE) : null;
}
