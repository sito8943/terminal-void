import type { OptionParts } from "./types";

export const LOOK_FILE = "look.json";

export const isTable = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

export const partsOf = (value: unknown): OptionParts => (isTable(value) ? value : typeof value === "string" ? { show: value } : {});

/** The shortest way to write an option, `null` when it says nothing of its own. */
export function optionValue(parts: OptionParts): string | OptionParts | null {
  const { show, ...rest }: OptionParts = Object.fromEntries(Object.entries(parts).filter(([, value]) => value !== undefined && value !== false));
  if (Object.keys(rest).length === 0) return show ?? null;
  return show === undefined ? rest : { show, ...rest };
}

/** For the camp's options and the hidden ones. In the order the game lists them; an empty list is not written. */
export function campList(list: readonly string[], id: string, on: boolean, order: readonly string[]): string[] | null {
  const chosen = order.filter((option) => (option === id ? on : list.includes(option)));
  return chosen.length > 0 ? chosen : null;
}

/** The painted squares of a 16×16 drawing ("#") as an SVG path. */
export const pathOf = (drawing: readonly string[]): string =>
  drawing.flatMap((row, y) => [...String(row).matchAll(/#+/g)].map((run) => `M${run.index} ${y}h${run[0].length}v1h-${run[0].length}z`)).join("");
