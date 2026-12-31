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

const shopNpcs = (game: GameData) => Object.values(game.npcs ?? {}).filter((npc) => npc.shop !== undefined);

/** Whether there is a shop in a room: only where an NPC with a shop stands; if no NPC has one, everywhere, as long as the game sells or buys something. */
export function shopHere(game: GameData, room: string): boolean {
  const shops = shopNpcs(game);
  if (shops.length > 0) return shops.some((npc) => npc.room === room);
  return Object.keys(game.shopItems).length > 0 || Object.keys(game.sellValues).length > 0;
}

/** The item ids the shops of a room sell (the union of its NPCs' lists), or undefined if the whole `shopItems` is sold. */
function soldIn(game: GameData, room: string | undefined): ReadonlySet<string> | undefined {
  const shops = shopNpcs(game);
  if (room === undefined || shops.length === 0) return undefined;
  return new Set(shops.filter((npc) => npc.room === room).flatMap((npc) => npc.shop ?? []));
}

/** What the shop sells to this character: potions, and the weapons of its class that aren't worse than one it owns. In a room, only what its shop NPCs sell (without a room: everything). */
export function shopOffers(game: GameData, c: Character, room?: string): ShopOffer[] {
  const owned = [c.weapon, ...c.spareWeapons];
  const sold = soldIn(game, room);
  return Object.entries(game.shopItems).flatMap(([key, price]) => {
    if (sold && !sold.has(key)) return [];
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
