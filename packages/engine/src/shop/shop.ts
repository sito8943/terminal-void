import { receive } from "../character";
import type { GameData } from "../game-data";
import { fail, line, msg, ref } from "../messages";
import type { StepResult } from "../step/types";
import type { Character, GameState } from "../types";
import { sellPrice, shopHere, shopOffers } from "./utils";

/** Pays and puts the item in the bag. Only the room's current offers can be bought. */
export function buy(game: GameData, state: GameState, c: Character, key: string): StepResult {
  if (!shopHere(game, state.room)) return fail(state, line("error.noShopHere", "error"));
  const offer = shopOffers(game, c, state.room).find((o) => o.item.id === key);
  if (!offer) return fail(state, line("error.notForSale", "error"));
  const { item, price } = offer;
  if (c.gold < price) return fail(state, msg("error.notEnoughGold", { price }, "error"));
  return {
    state: { ...state, character: receive({ ...c, gold: c.gold - price }, item) },
    messages: [msg("shop.bought", { item: ref("item", key), price }, "good")],
  };
}

/** Sells a weapon from the bag, where there is a shop. The equipped one isn't for sale. */
export function sell(game: GameData, state: GameState, c: Character, id: string): StepResult {
  if (!shopHere(game, state.room)) return fail(state, line("error.noShopHere", "error"));
  if (id === c.weapon.id) return fail(state, line("error.sellEquipped", "error"));
  const weapon = c.spareWeapons.find((w) => w.id === id);
  if (!weapon) return fail(state, line("error.noSuchWeapon", "error"));
  const price = sellPrice(game, weapon);
  if (price === null) return fail(state, line("error.notSellable", "error"));

  const character = { ...c, gold: c.gold + price, spareWeapons: c.spareWeapons.filter((w) => w !== weapon) };
  return { state: { ...state, character }, messages: [msg("shop.sold", { item: ref("item", id), price }, "good")] };
}
