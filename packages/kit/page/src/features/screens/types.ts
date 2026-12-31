import type { ViewId } from "@/shared/lib";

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
  /** Its texts, as places in `texts/<lang>.json` ("words.ui.titles.title"); one that ends in "." takes everything under it. Also
   * the texts of things with no page of their own (titles, genders, things in rooms). */
  texts: readonly string[];
  /** The labels of its buttons a game can write over the app's (`words.ui.options.<key>`): the app's keys, not the options'. */
  labels?: readonly string[];
  /** The options of `look.json` it shows. */
  options: readonly string[];
  goes: readonly Way[];
  /** The screens of the app (ids of `pictures/screens/`) this one stands for: each may have a background picture. */
  backgrounds: readonly string[];
  /** The parts of the studio where the things it shows are written (their names and descriptions). */
  things?: readonly ViewId[];
  /** Not a screen of its own: a dialog over whatever screen the player is on. */
  dialog?: true;
}
