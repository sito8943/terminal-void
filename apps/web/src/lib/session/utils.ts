import type { GameState, Message, Tone } from "@terminal-void/engine";
import type { FeedbackKey, FeedbackParams } from "../../lang";
import { BATTLE_ROOT } from "../../views";
import { SCREENS, type Screen } from "../screens";
import type { HistoryEntry, Session } from "./types";

export const engineLine = (message: Message): HistoryEntry => ({ type: "engine", message });

export const feedbackLine = <K extends FeedbackKey>(key: K, params: FeedbackParams[K], tone: Tone): HistoryEntry =>
  ({ type: "feedback", key, params, tone }) as HistoryEntry;

export const echo = (text: string): HistoryEntry => ({ type: "echo", text: `> ${text}` });

/** A session on the title screen, unless told otherwise. */
export const createSession = (game: GameState, screen: Screen = SCREENS.title, { slot, others }: Pick<Session, "slot" | "others"> = { slot: 1, others: {} }): Session =>
  ({ game, slot, others, screen, battleMenu: BATTLE_ROOT, draftName: "" });
