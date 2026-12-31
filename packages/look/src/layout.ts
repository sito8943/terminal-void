import type { LayoutBreakpoint, LayoutCorner, OptionGroup, OptionIcon } from "./types";

export const LAYOUT_CORNERS: readonly LayoutCorner[] = ["topLeft", "topRight", "bottomLeft", "bottomRight"];

/** Smallest first. */
export const LAYOUT_BREAKPOINTS: readonly LayoutBreakpoint[] = ["phone", "tablet", "desktop"];

/** The narrowest width, in CSS pixels, of each breakpoint. */
export const BREAKPOINT_WIDTHS: Readonly<Record<LayoutBreakpoint, number>> = { phone: 0, tablet: 640, desktop: 1024 };

/** The group of each option that has one; the `move` group is the exits with a direction (`goForward`…`goDown`). The rest stay in the list. */
export const OPTION_GROUPS: Readonly<Partial<Record<OptionIcon, OptionGroup>>> = {
  map: "system", help: "system", settings: "system", credits: "system", log: "system", save: "system", mainMenu: "system",
  character: "hero", inventory: "hero", quests: "hero",
  goForward: "move", goBack: "move", goLeft: "move", goRight: "move", goUp: "move", goDown: "move",
};

/** Where each group stands, by width. On a phone the hero's options join the system ones in one bar at the top, before them. */
export const GROUP_CORNERS: Readonly<Record<LayoutBreakpoint, Readonly<Record<OptionGroup, LayoutCorner>>>> = {
  phone: { hero: "topRight", system: "topRight", move: "bottomRight" },
  tablet: { hero: "topLeft", system: "topRight", move: "bottomRight" },
  desktop: { hero: "topLeft", system: "topRight", move: "bottomRight" },
};

/** The breakpoint of a screen width. */
export function breakpointOf(width: number): LayoutBreakpoint {
  return width >= BREAKPOINT_WIDTHS.desktop ? "desktop" : width >= BREAKPOINT_WIDTHS.tablet ? "tablet" : "phone";
}
