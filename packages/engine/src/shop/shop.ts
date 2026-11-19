import { createItem, createWeapon } from "../character";
import { fail, msg } from "../messages";
import type { StepResult } from "../step/types";
import type { Character, GameState } from "../types";
import { shopOffers } from "./utils";

/** Pays and gives the item (to the bag) or the weapon (equipped). Only current offers can be bought. */
export function buy(state: GameState, c: Character, kind: "item" | "weapon", key: string): StepResult {
  const offer = shopOffers(c).find((o) => o.kind === kind && o.key === key);
  if (!offer) return fail(state, "The shop doesn't sell that to you.");
  if (c.gold < offer.price) return fail(state, `Not enough gold. You need ${offer.price} gold.`);

  const paid = { ...c, gold: c.gold - offer.price };
  const character =
    offer.kind === "item"
      ? { ...paid, inventory: [...paid.inventory, createItem(offer.key)] }
      : { ...paid, weapon: createWeapon(offer.key) };

  return {
    state: { ...state, character },
    messages: [msg(`You bought ${offer.name} for ${offer.price} gold.`, "good")],
  };
}
