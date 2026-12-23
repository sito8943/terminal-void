import type { GameState, Message, Tone } from "@terminal-void/engine";
import type { FeedbackKey, FeedbackParams } from "../../lang";
import { BATTLE_ROOT } from "../../views";
import { SCREENS } from "../screens";
import type { HistoryEntry, Session } from "./types";

export const engineLine = (message: Message): HistoryEntry => ({ type: "engine", message });

export const feedbackLine = <K extends FeedbackKey>(key: K, params: FeedbackParams[K], tone: Tone): HistoryEntry =>
  ({ type: "feedback", key, params, tone }) as HistoryEntry;

export const echo = (text: string): HistoryEntry => ({ type: "echo", text: `> ${text}` });

/** A session on the title screen. */
export const createSession = (game: GameState): Session => ({ game, screen: SCREENS.title, battleMenu: BATTLE_ROOT, draftName: "" });
