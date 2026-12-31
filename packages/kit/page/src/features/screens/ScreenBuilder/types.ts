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
