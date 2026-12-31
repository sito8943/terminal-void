/** An option as the preview draws it. */
export interface OptionView {
  id: string;
  /** What its button says. */
  says: string;
  show: string;
  wide: boolean;
  icon: readonly string[];
  picture: string | undefined;
  size: number;
}

/** The two things of a corner with a look of their own: the box of a group, and its buttons. */
export type BoxPart = "corner" | "button";

export interface Size {
  width: number;
  height: number;
}

/** A point from the middle of the preview's place. */
export interface Point {
  x: number;
  y: number;
}

/** How near the preview is, and how far its middle is from the middle of its place. */
export interface View extends Point {
  zoom: number;
}

/** What a dialog of the game says, and its buttons. */
export interface DialogView {
  title: string;
  lines: readonly string[];
  buttons: readonly { label: string; detail: string }[];
}

/** A row of a panel the app builds itself. `text`: where the game writes its name. */
export interface AppRow {
  label: string;
  detail?: string | undefined;
  text?: readonly string[] | undefined;
}

/** What the app's own views put in a panel, with sample values. */
export interface AppPanel {
  title: string;
  lines: readonly string[];
  rows: readonly AppRow[];
  question?: string | undefined;
}

/** Where a game has a shop, as the game decides it: nowhere, only where a shop NPC stands, or everywhere. */
export type Shop = { at: "none" } | { at: "npc"; npc: string } | { at: "everywhere" };
