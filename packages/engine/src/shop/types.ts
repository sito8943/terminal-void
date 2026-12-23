import type { Weapon } from "../types";

/** Something on sale. Names/descriptions are translated by the UI from `key`. */
export type ShopOffer =
  | { kind: "item"; key: string; price: number }
  | { kind: "weapon"; key: string; weapon: Weapon; price: number };
