import type { Message, Tone } from "@terminal-void/engine";
import type { FeedbackKey, FeedbackParams } from "../../lang";
import { HISTORY_LIMIT } from "./constants";
import type { HistoryLine } from "./types";

export const randomSeed = (): number => crypto.getRandomValues(new Uint32Array(1))[0] ?? 1;

export const engineLine = (message: Message): HistoryLine => ({ type: "engine", message });

export const feedbackLine = <K extends FeedbackKey>(key: K, params: FeedbackParams[K], tone: Tone): HistoryLine =>
  ({ type: "feedback", key, params, tone }) as HistoryLine;

export const echo = (text: string): HistoryLine => ({ type: "echo", text: `> ${text}` });

export const appendHistory = (history: HistoryLine[], lines: HistoryLine[]): HistoryLine[] =>
  [...history, ...lines].slice(-HISTORY_LIMIT);
