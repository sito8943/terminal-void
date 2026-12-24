import { BAR_WIDTH } from "./constants";

/** "[########------------]" for a part from 0 to 1. */
export function progressBar(part: number): string {
  const full = Math.round(Math.min(Math.max(part, 0), 1) * BAR_WIDTH);
  return `[${"#".repeat(full)}${"-".repeat(BAR_WIDTH - full)}]`;
}
