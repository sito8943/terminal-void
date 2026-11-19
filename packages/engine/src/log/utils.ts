import { LOG_LIMIT } from "./constants";

export const appendLog = (log: string[], ...entries: string[]): string[] =>
  [...log, ...entries].slice(-LOG_LIMIT);
