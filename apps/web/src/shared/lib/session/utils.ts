import type { GameState, Message, Tone } from "@terminal-void/engine";
import type { FeedbackKey, FeedbackParams } from "@/lang";
import { BATTLE_ROOT } from "@/shared/views";
import { SCREENS, type Screen } from "@/shared/lib/screens";
import type { HistoryEntry, Session } from "./types";

export const engineLine = (message: Message): HistoryEntry => ({ type: "engine", message });

export const feedbackLine = <K extends FeedbackKey>(key: K, params: FeedbackParams[K], tone: Tone): HistoryEntry =>
  ({ type: "feedback", key, params, tone }) as HistoryEntry;

/** Won, lost or fled. Enemies that go first can end it before the hero has a turn. */
export const fightEnded = (before: GameState, after: GameState, messages: readonly Message[]): boolean =>
  after.phase.kind !== "battle" && (before.phase.kind === "battle" || messages.some(({ key }) => key === "battle.defeat.2"));

export const echo = (text: string): HistoryEntry => ({ type: "echo", text: `> ${text}` });

/** A session on the title screen, unless told otherwise. */
export const createSession = (game: GameState, screen: Screen = SCREENS.title, { slot, others }: Pick<Session, "slot" | "others"> = { slot: 1, others: {} }): Session =>
  ({ game, slot, others, screen, battleMenu: BATTLE_ROOT, draftName: "" });
