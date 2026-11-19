import type { Message } from "../types";
import { LOG_LIMIT } from "./constants";

export const appendLog = (log: Message[], ...entries: Message[]): Message[] =>
  [...log, ...entries].slice(-LOG_LIMIT);
