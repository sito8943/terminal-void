import type { ItemKey, WeaponKey } from "../data";

export type ShopOffer =
  | { kind: "item"; key: ItemKey; name: string; detail: string; price: number }
  | { kind: "weapon"; key: WeaponKey; name: string; detail: string; price: number };
