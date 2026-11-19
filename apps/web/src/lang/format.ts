// Formatting helpers shared by every locale (no translations here).

/** True when every value is present (old log entries may lack newer params). */
export const known = (...values: unknown[]): boolean => values.every((v) => v !== undefined);

/** "a–b", or just "a" when both ends are the same. */
export const range = (from: number, to: number): string => (from === to ? String(from) : `${from}–${to}`);

/** Dice expression and result ("1d8+1=7"); "" for flat values ("4") or missing data. */
export function rolled(dice: string | undefined, result: number | undefined): string {
  return dice && dice.includes("d") && result !== undefined ? `${dice}=${result}` : "";
}

/** Joins the visible dice fragments in front of a line: "🎲 14 · 1d8+1=7 · ". Hidden/empty ones are dropped. */
export function lead(...parts: (string | false | undefined)[]): string {
  const visible = parts.filter((p): p is string => typeof p === "string" && p.length > 0);
  return visible.length ? `${visible.join(" · ")} · ` : "";
}
