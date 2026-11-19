import type { StepResult } from "../step/types";
import type { Character, Enemy, GameState, Message, MessageKey, MessageParams, Ref, RefKind, Tone } from "../types";

export function msg<K extends MessageKey>(key: K, params: MessageParams[K], tone: Tone = "info"): Message {
  return { key, params, tone } as Message;
}

/** Message without params. */
export function line<K extends MessageKey>(key: K, tone: Tone = "info"): Message {
  return { key, params: {}, tone } as Message;
}

export const ref = (kind: RefKind, id: string): Ref => ({ ref: kind, id });

/** How a fighter is named in messages: the hero by name, enemies by translatable id. */
export const nameOf = (f: Character | Enemy): string | Ref => ("name" in f ? f.name : ref("enemy", f.id));

/** Rejected action: state unchanged + one error message. */
export const fail = (state: GameState, message: Message): StepResult => ({ state, messages: [message] });
