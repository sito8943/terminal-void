import type { Item } from "../types";

/** Something on sale. Names/descriptions are translated by the UI from the item's `id`. */
export interface ShopOffer {
  item: Item;
  price: number;
}
