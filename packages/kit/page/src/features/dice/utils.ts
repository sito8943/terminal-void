import { tableOf } from "@/shared/lib/data";
import { ADVANTAGE_WAYS, D20 } from "./constants";
import type { AdvantageNow, EventRow, RuleLimits } from "./types";

/** How many of 100 rolls of a d20 do it. */
export function chanceOf(chance: NonNullable<RuleLimits["chance"]>, roll: number): number {
  const faces = { from: D20 + 1 - roll, upTo: roll, exactly: 1 }[chance];
  return (Math.min(Math.max(faces, 0), D20) * 100) / D20;
}

/** The chance of something a high d20 does (in 100 rolls) when several are rolled and the best or the worst counts. One decimal. */
export function chanceWith(kind: "advantage" | "disadvantage", percent: number, dice: number): number {
  const one = percent / 100;
  const all = kind === "advantage" ? 1 - (1 - one) ** dice : one ** dice;
  return Math.round(all * 1000) / 10;
}

/** What `advantage` of data/rules.json does. Missing: two d20, as the engine. */
export function advantageOf(rule: unknown): AdvantageNow {
  const { dice, bonus } = tableOf(rule);
  if (typeof bonus === "number") return { way: "bonus", amount: bonus };
  return { way: "dice", amount: typeof dice === "number" ? dice : ADVANTAGE_WAYS.dice.usual };
}

/** The rows of `exploreTable`. Undefined: they can't be read, and the checker says why. */
export function eventsOf(table: unknown): EventRow[] | undefined {
  if (!Array.isArray(table) || table.length === 0) return undefined;
  const rows = table.flatMap((row: unknown) => {
    const [kind, max] = Array.isArray(row) ? (row as unknown[]) : [];
    return typeof kind === "string" && typeof max === "number" ? [{ kind, max }] : [];
  });
  return rows.length === table.length ? rows : undefined;
}

/** How many of 100 explorations end in the row at `index`. */
export function eventChance(rows: readonly EventRow[], index: number): number {
  const upTo = (at: number) => (at < 0 ? 0 : chanceOf("upTo", at === rows.length - 1 ? D20 : (rows[at]?.max ?? 0)));
  return Math.max(upTo(index) - upTo(index - 1), 0);
}

/** The numbers the row at `index` can end at: after the row before it, and before the next one. */
export const eventLimits = (rows: readonly EventRow[], index: number): { min: number; max: number } => ({
  min: index === 0 ? 0 : (rows[index - 1]?.max ?? 0) + 1,
  max: (index + 1 >= rows.length - 1 ? D20 : (rows[index + 1]?.max ?? D20)) - 1,
});

/** The table as the file writes it, with the row at `index` ending at `max`. The last row always takes what is left. */
export const withEventMax = (rows: readonly EventRow[], index: number, max: number): [string, number][] =>
  rows.map((row, at) => [row.kind, at === rows.length - 1 ? D20 : at === index ? max : row.max]);
