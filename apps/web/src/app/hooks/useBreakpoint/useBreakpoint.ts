import { useSyncExternalStore } from "react";
import type { LayoutBreakpoint } from "@terminal-void/look";
import { currentBreakpoint, watchBreakpoint } from "./utils";

/** The breakpoint of the window's width, kept up to date. */
export const useBreakpoint = (): LayoutBreakpoint => useSyncExternalStore(watchBreakpoint, currentBreakpoint, () => "phone");
