// Formatting helpers shared by every locale (no translations here).

/**
 * Invisible markers around dice details, so the UI can color them apart from the story text.
 * Private-use characters: never typed by players, stripped before display (lib/utils/richText).
 */
export const DICE_START = "\uE000";
export const DICE_END = "\uE001";

/** Marks text as a dice detail ("" stays ""). */
export const mark = (text: string): string => (text ? `${DICE_START}${text}${DICE_END}` : "");

/** True when every value is present (old log entries may lack newer params). */
export const known = (...values: unknown[]): boolean => values.every((v) => v !== undefined);

/** "a–b", or just "a" when both ends are the same. */
export const range = (from: number, to: number): string => (from === to ? String(from) : `${from}–${to}`);

/** Dice expression and result ("1d8+1=7"); "" for flat values ("4") or missing data. */
export function rolled(dice: string | undefined, result: number | undefined): string {
  return dice && dice.includes("d") && result !== undefined ? `${dice}=${result}` : "";
}

/** Fixed amount after a roll: " + 3", " − 2", or "" for 0. */
export const plus = (n: number | undefined): string => (!n ? "" : n > 0 ? ` + ${n}` : ` − ${-n}`);

/** d20 with its bonus and total: "14 + 5 = 19". */
export const total = (roll: number, bonus: number): string => (bonus ? `${roll}${plus(bonus)} = ${roll + bonus}` : String(roll));

/** Joins the visible dice fragments in front of a line: "🎲 14 · 1d8+1=7 · " (marked). Hidden/empty ones are dropped. */
export function lead(...parts: (string | false | undefined)[]): string {
  const visible = parts.filter((p): p is string => typeof p === "string" && p.length > 0);
  return visible.length ? mark(`${visible.join(" · ")} · `) : "";
}

/** A name as a column of a monospace list. A name as long as the column, or longer, still gets a space after it. */
export const column = (name: string, width: number): string => (name.length < width ? name.padEnd(width) : `${name} `);

/** Why a roll with advantage is what it is: every d20 rolled, the one that counts first ("14, 8, 3"), or what was added ("+5"). */
export const advantageDetail = ({ roll, other, others, flat }: { roll: number; other: number; others?: string | undefined; flat?: number | undefined }): string =>
  flat === undefined ? `${roll}, ${others ?? other}` : flat < 0 ? `−${-flat}` : `+${flat}`;
