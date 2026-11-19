import type { ItemKey, WeaponKey } from "../data";
import type { Dice } from "../types";

/** Something on sale. Names/descriptions are translated by the UI from `key`. */
export type ShopOffer =
  | { kind: "item"; key: ItemKey; price: number }
  | { kind: "weapon"; key: WeaponKey; damage: Dice; price: number };
