import { entryOf, lookup, type GameData } from "../game-data";
import type { Character, Weapon } from "../types";
import type { ShopOffer } from "./types";

/** What the shop sells to this character: items + weapons of its class, none cheaper than the best one it owns. */
export function shopOffers(game: GameData, c: Character): ShopOffer[] {
  const offers: ShopOffer[] = [];
  const weapons = [c.weapon, ...c.spareWeapons];
  const owned = weapons.map((w) => w.id);
  const bestPrice = Math.max(...owned.map((id) => entryOf(game.shopWeapons, id)?.price ?? 0));
  for (const [key, price] of Object.entries(game.shopItems)) {
    offers.push({ kind: "item", key, price });
  }
  // Nothing here beats a legendary weapon.
  if (weapons.some((w) => w.legendary)) return offers;
  for (const [key, sale] of Object.entries(game.shopWeapons)) {
    if (owned.includes(key) || sale.class !== c.stats.id) continue;
    // Same price is fine: older saves may have a mage with a war hammer, who can still get a void staff.
    if (sale.price < bestPrice) continue;
    offers.push({ kind: "weapon", key, weapon: lookup(game, "weapons", key), price: sale.price });
  }
  return offers;
}

/** Gold the shop pays for a weapon, or null if it doesn't want it. */
export function sellPrice(game: GameData, weapon: Weapon): number | null {
  const value = entryOf(game.shopWeapons, weapon.id)?.price ?? entryOf(game.starterWeaponValues, weapon.id);
  return value ? Math.floor(value * game.rules.sellShare) : null;
}
