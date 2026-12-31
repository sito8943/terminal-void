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
