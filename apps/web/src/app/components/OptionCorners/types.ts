import type { BoxLook, LayoutCorner } from "@terminal-void/look";
import type { Option } from "@/shared/views";

/** Where each option of a screen stands, by its index in the screen's options: the cursor and the typed numbers use those. */
export interface PlacedOptions {
  /** The ones in a corner, so not in the list. */
  cornered: ReadonlySet<number>;
  /** By corner, in the order they stand there. */
  corners: Readonly<Record<LayoutCorner, readonly number[]>>;
}

export interface CornerProps {
  options: readonly Option[];
  /** The options it shows, in order. */
  indices: readonly number[];
  /** How the game wants the box of the corner and each button. */
  corner?: BoxLook | undefined;
  button?: BoxLook | undefined;
  /** Highlighted option (keyboard cursor). */
  selected: number;
  onChoose: (option: Option) => void;
  onHover: (index: number) => void;
}

export interface OptionCornersProps extends Omit<CornerProps, "indices"> {
  placed: PlacedOptions;
  /** Not yet: they keep their room, unseen. */
  visible: boolean;
  /** The rows at the top and at the bottom, to leave their room in the column. */
  topRef: (element: HTMLElement | null) => void | (() => void);
  bottomRef: (element: HTMLElement | null) => void | (() => void);
}
