import { BREAKPOINT_WIDTHS, LAYOUT_BREAKPOINTS, type LayoutBreakpoint } from "@terminal-void/look";

/** The media query of a breakpoint's narrowest width. */
export const queryOf = (breakpoint: LayoutBreakpoint): string => `(min-width: ${BREAKPOINT_WIDTHS[breakpoint]}px)`;

/** The widest breakpoint the window reaches; "phone" where there is no window to ask. */
export const currentBreakpoint = (): LayoutBreakpoint =>
  LAYOUT_BREAKPOINTS.findLast((breakpoint) => typeof window !== "undefined" && window.matchMedia?.(queryOf(breakpoint)).matches === true) ?? "phone";

/** Calls `onChange` when the window gets into another breakpoint. Returns how to stop. */
export function watchBreakpoint(onChange: () => void): () => void {
  const lists = LAYOUT_BREAKPOINTS.flatMap((breakpoint) => window.matchMedia?.(queryOf(breakpoint)) ?? []);
  lists.forEach((list) => list.addEventListener("change", onChange));
  return () => lists.forEach((list) => list.removeEventListener("change", onChange));
}
