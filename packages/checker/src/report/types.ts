import type { Problem } from "../types";

/** One topic of checks: its name is said if the data is too broken to finish it. */
export interface Rule<T> {
  topic: string;
  find: (subject: T) => Problem[];
}
