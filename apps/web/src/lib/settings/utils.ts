import { DEFAULT_SETTINGS, DICE_CATEGORIES } from "./constants";
import type { Settings } from "./types";

/** Validates stored settings: unknown or missing values fall back to the defaults. */
export function parseSettings(text: string | null | undefined): Settings {
  let data: unknown;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  const stored = typeof data === "object" && data !== null ? (data as { dice?: unknown }).dice : undefined;
  const dice = { ...DEFAULT_SETTINGS.dice };
  if (typeof stored === "object" && stored !== null) {
    for (const c of DICE_CATEGORIES) {
      const v = (stored as Record<string, unknown>)[c];
      if (typeof v === "boolean") dice[c] = v;
    }
  }
  return { dice };
}
