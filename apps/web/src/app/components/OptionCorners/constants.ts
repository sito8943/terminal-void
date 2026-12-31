import type { LayoutCorner, OptionGroup, OptionIcon } from "@terminal-void/look";

/** The rows of the screen with corners: each one's left and right corner. */
export const CORNER_ROWS: readonly { edge: "top" | "bottom"; corners: readonly [LayoutCorner, LayoutCorner]; className: string }[] = [
  { edge: "top", corners: ["topLeft", "topRight"], className: "top-0 items-start pt-[max(0.5rem,env(safe-area-inset-top))] pb-2" },
  { edge: "bottom", corners: ["bottomLeft", "bottomRight"], className: "bottom-0 items-end pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2" },
];

/** The groups, in the order they stand when they share a corner. */
export const GROUP_ORDER: readonly OptionGroup[] = ["hero", "system", "move"];

/** The buttons of the pad, round it: the order of ← and →. Each with its place in the 3×3 grid; up and down, in a column apart. */
export const PAD: readonly { icon: OptionIcon; className: string }[] = [
  { icon: "goLeft", className: "col-start-1 row-start-2" },
  { icon: "goForward", className: "col-start-2 row-start-1" },
  { icon: "goRight", className: "col-start-3 row-start-2" },
  { icon: "goBack", className: "col-start-2 row-start-3" },
  { icon: "goUp", className: "col-start-4 row-start-1" },
  { icon: "goDown", className: "col-start-4 row-start-3" },
];

/** A button of a corner; `layout.button` writes over its background and its corners. */
export const BUTTON_CLASS =
  "flex cursor-pointer items-center justify-center gap-2 border bg-bg/80 font-mono focus-visible:outline-none pointer-coarse:active:border-accent";
