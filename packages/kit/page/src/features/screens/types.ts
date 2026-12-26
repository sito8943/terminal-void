export type FlowId = "start" | "hero" | "adventure" | "battle" | "system";

/** Where a screen leads. `by`: the option (of `look.json`) that does it; none when the game goes there by itself or with a button of its own. */
export interface Way {
  to: string;
  by?: string;
}

/** One screen of the game, as the maker sees it on the map of screens. */
export interface Screen {
  id: string;
  flow: FlowId;
  /** Column and row on the map. */
  at: readonly [number, number];
  /** Its texts, as places in `texts/<lang>.json` ("words.ui.titles.title"); one that ends in "." takes everything under it. */
  texts: readonly string[];
  /** The options of `look.json` it shows. */
  options: readonly string[];
  goes: readonly Way[];
}
