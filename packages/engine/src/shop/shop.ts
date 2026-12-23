import { createItem, createWeapon } from "../character";
import type { GameData } from "../game-data";
import { fail, line, msg, ref } from "../messages";
import type { StepResult } from "../step/types";
import type { Character, GameState } from "../types";
import { sellPrice, shopOffers } from "./utils";

/** Pays and puts the item or the weapon in the bag. Only current offers can be bought. */
export function buy(game: GameData, state: GameState, c: Character, kind: "item" | "weapon", key: string): StepResult {
  const offer = shopOffers(game, c).find((o) => o.kind === kind && o.key === key);
  if (!offer) return fail(state, line("error.notForSale", "error"));
  if (c.gold < offer.price) return fail(state, msg("error.notEnoughGold", { price: offer.price }, "error"));

  const paid = { ...c, gold: c.gold - offer.price };
  const character =
    offer.kind === "item"
      ? { ...paid, inventory: [...paid.inventory, createItem(game, offer.key)] }
      : { ...paid, spareWeapons: [...paid.spareWeapons, createWeapon(game, offer.key)] };

  return {
    state: { ...state, character },
    messages: [msg("shop.bought", { item: ref(offer.kind, offer.key), price: offer.price }, "good")],
  };
}

/** Sells a weapon from the bag. The equipped one isn't for sale. */
export function sell(game: GameData, state: GameState, c: Character, id: string): StepResult {
  if (id === c.weapon.id) return fail(state, line("error.sellEquipped", "error"));
  const weapon = c.spareWeapons.find((w) => w.id === id);
  if (!weapon) return fail(state, line("error.noSuchWeapon", "error"));
  const price = sellPrice(game, weapon);
  if (price === null) return fail(state, line("error.notSellable", "error"));

  const character = { ...c, gold: c.gold + price, spareWeapons: c.spareWeapons.filter((w) => w !== weapon) };
  return { state: { ...state, character }, messages: [msg("shop.sold", { item: ref("weapon", id), price }, "good")] };
}
