// Formatting helpers shared by every locale (no translations here).

/** " · 1d8+1=7" for rolled dice; nothing for flat values ("4") or missing dice (old logs). */
export function diceText(dice: string | undefined, roll: number | undefined): string {
  return dice && dice.includes("d") && roll !== undefined ? ` · ${dice}=${roll}` : "";
}

/** "🎲 4d6+16=32 · " leading a line (e.g. potions); nothing for flat values. */
export function diceLead(dice: string | undefined, roll: number | undefined): string {
  return dice && dice.includes("d") && roll !== undefined ? `🎲 ${dice}=${roll} · ` : "";
}
