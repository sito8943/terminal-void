import { canReceive, createItem } from "../character";
import { diceAverage } from "../dice";
import { entryOf, type GameData } from "../game-data";
import type { Character, Weapon } from "../types";
import type { ShopOffer } from "./types";

/** What a weapon is worth to the shop. Undefined for the ones it has no price for. */
const worthOf = (game: GameData, { id }: Weapon): number | undefined => entryOf(game.shopItems, id) ?? entryOf(game.sellValues, id);

const averageDamage = (w: Weapon): number => diceAverage(w.damage) + (w.bonus ?? 0);
const isAsGood = (a: Weapon, b: Weapon): boolean => averageDamage(a) >= averageDamage(b) && (a.spellBonus ?? 0) >= (b.spellBonus ?? 0);

/** One is worse than another by its price or, if the shop has none for it, by what it does; never if it deals another damage type (holy against the undead). */
function isWorse(game: GameData, price: number, weapon: Weapon, owned: Weapon): boolean {
  if (weapon.damageType !== owned.damageType) return false;
  const worth = worthOf(game, owned);
  if (worth !== undefined) return price < worth;
  // Unknown ones, from old saves, have numbers of another scale.
  return entryOf(game.items, owned.id) !== undefined && isAsGood(owned, weapon);
}

/** What the shop sells to this character: potions, and the weapons of its class that aren't worse than one it owns. */
export function shopOffers(game: GameData, c: Character): ShopOffer[] {
  const owned = [c.weapon, ...c.spareWeapons];
  return Object.entries(game.shopItems).flatMap(([key, price]) => {
    const item = createItem(game, key);
    // Same price is fine: older saves may have a mage with a war hammer, who can still get a void staff.
    const isWanted = canReceive(c, item) && !(item.type === "weapon" && owned.some((w) => isWorse(game, price, item, w)));
    return isWanted ? [{ item, price }] : [];
  });
}

/** Gold the shop pays for a weapon, or null if it doesn't want it. */
export function sellPrice(game: GameData, weapon: Weapon): number | null {
  const value = worthOf(game, weapon);
  return value ? Math.floor(value * game.rules.sellShare) : null;
}
