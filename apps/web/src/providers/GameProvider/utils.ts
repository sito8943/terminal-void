import type { Message, Tone } from "@terminal-void/engine";
import { HISTORY_LIMIT } from "./constants";
import type { HistoryLine } from "./types";

export const randomSeed = (): number => crypto.getRandomValues(new Uint32Array(1))[0] ?? 1;

export const line = (text: string, tone: Tone = "info"): Message => ({ text, tone });

export const echo = (text: string): HistoryLine => ({ text: `> ${text}`, tone: "info", echo: true });

export const appendHistory = (history: HistoryLine[], lines: HistoryLine[]): HistoryLine[] =>
  [...history, ...lines].slice(-HISTORY_LIMIT);
