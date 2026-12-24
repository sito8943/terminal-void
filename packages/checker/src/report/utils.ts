import type { Problem } from "../types";
import type { Rule } from "./types";

export const error = (where: string, message: string): Problem => ({ level: "error", where, message });
export const warning = (where: string, message: string): Problem => ({ level: "warning", where, message });

/** Letters to add, remove or change to turn one word into the other. */
function distance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next.push(Math.min((next[j - 1] ?? 0) + 1, (row[j] ?? 0) + 1, (row[j - 1] ?? 0) + (a[i - 1] === b[j - 1] ? 0 : 1)));
    }
    row = next;
  }
  return row[b.length] ?? 0;
}

/** The id that looks most like this one, if any is close enough to be a typo. */
export function closest(id: string, ids: readonly string[]): string | undefined {
  const near = ids
    .map((other) => ({ other, far: distance(id.toLowerCase(), other.toLowerCase()) }))
    .filter(({ far }) => far <= Math.max(2, Math.floor(id.length / 3)))
    .toSorted((a, b) => a.far - b.far);
  return near[0]?.other;
}

/** "Did you mean …?", or what can be written there. */
export function suggestion(id: string, ids: readonly string[]): string {
  const near = closest(id, ids);
  if (near !== undefined) return `Did you mean "${near}"?`;
  return ids.length > 0 ? `Use one of: ${ids.join(", ")}.` : "There are none yet: add one first.";
}

/** Runs every rule. One that trips over broken data says so and the others still run. */
export const runRules = <T>(rules: readonly Rule<T>[], subject: T): Problem[] =>
  rules.flatMap(({ topic, find }) => {
    try {
      return find(subject);
    } catch (reason) {
      return [error(topic, `Could not finish this check: ${reason instanceof Error ? reason.message : String(reason)}. Fix the other errors and run it again.`)];
    }
  });
