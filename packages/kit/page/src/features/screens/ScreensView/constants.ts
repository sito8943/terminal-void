import { Position } from "@xyflow/react";
import type { CardLook } from "./types";

/** The size of a card, and how far apart they are, in each look. */
export const SIZES: Record<CardLook, { width: number; height: number; column: number; row: number }> = {
  simple: { width: 180, height: 104, column: 260, row: 190 },
  preview: { width: 160, height: 250, column: 240, row: 340 },
};
/** How long the minimap stays with nothing moving. */
export const MINIMAP_IDLE_MS = 10_000;
/** Buttons a preview shows before "+n". */
export const SHOWN_OPTIONS = 4;
export const FIT = { padding: { top: "96px", bottom: "120px", x: "32px" } } as const;
export const SIDES = [Position.Top, Position.Right, Position.Bottom, Position.Left];
