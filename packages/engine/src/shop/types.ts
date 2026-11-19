import type { ItemKey, WeaponKey } from "../data";

/** Something on sale. Names/descriptions are translated by the UI from `key`. */
export type ShopOffer =
  | { kind: "item"; key: ItemKey; price: number }
  | { kind: "weapon"; key: WeaponKey; damage: number; price: number };
