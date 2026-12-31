import type { LayoutBreakpoint, OptionIcon } from "@terminal-void/look";

/** The address of the builder among the screens: no screen of the game has this id. */
export const LAYOUT_PAGE = "layout";

/** The screen the preview draws: the game's menu. */
export const PREVIEW_SCREEN = "explore";

/** The size of the preview of each width, in CSS pixels: a common phone, tablet and computer. */
export const FRAMES: Readonly<Record<LayoutBreakpoint, { width: number; height: number }>> = {
  phone: { width: 390, height: 844 },
  tablet: { width: 820, height: 1180 },
  desktop: { width: 1440, height: 900 },
};

export const MAX_RADIUS = 64;

/** An icon of the movement pad, in CSS pixels, when the game says no size. */
export const PAD_ICON = 24;

/** What the color picker shows while no color is said. */
export const NO_COLOR = "#000000";

/** How many lines of story the preview shows. */
export const SAMPLE_LINES = 4;

/** The rows of the screen with corners: each one's left and right corner. */
export const CORNER_ROWS = [
  { edge: "top", corners: ["topLeft", "topRight"] },
  { edge: "bottom", corners: ["bottomLeft", "bottomRight"] },
] as const;

/** The exits of the movement pad; each one's place is in the styles. */
export const PAD: readonly OptionIcon[] = ["goForward", "goLeft", "goRight", "goBack", "goUp", "goDown"];
