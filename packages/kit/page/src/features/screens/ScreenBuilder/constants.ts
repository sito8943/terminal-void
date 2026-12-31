import type { LayoutBreakpoint, OptionIcon } from "@terminal-void/look";

/** The screen of the game menu: the only one with the exits' pad, and where camp-only options are not. */
export const MENU_SCREEN = "explore";

/** A screen of the flows of fights keeps every option in the list, as the game does; so does what is met before one. */
export const FIGHT_FLOW = "battle";
export const ENCOUNTER_SCREEN = "encounter";

/** The app's screen with the map, shaded whole as the game does. */
export const MAP_STEP = "map";

/** The app's screen that shows the picture of the place before its own. */
export const PLACE_FIRST = "menu";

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

/** How far the preview zooms, as a share of the size that fits. */
export const MIN_ZOOM = 0.5;
export const MAX_ZOOM = 4;
/** What one press of − or + multiplies or divides the zoom by. */
export const ZOOM_STEP = 1.25;
/** How far the pointer goes before a press is a drag, in pixels. */
export const DRAG_SLACK = 4;
