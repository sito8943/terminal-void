import type { StepResult } from "../step/types";
import type { Character, Enemy, GameState, Message, MessageKey, MessageParams, Names, Ref, RefKind, Tone } from "../types";

export function msg<K extends MessageKey>(key: K, params: MessageParams[K], tone: Tone = "info"): Message {
  return { key, params, tone } as Message;
}

/** Message without params. */
export function line<K extends MessageKey>(key: K, tone: Tone = "info"): Message {
  return { key, params: {}, tone } as Message;
}

export const ref = (kind: RefKind, id: string): Ref => ({ ref: kind, id });

/** How a fighter is named in messages: the hero by name, enemies by translatable id (and number in groups). */
export const nameOf = (f: Character | Enemy): string | Ref => {
  if ("name" in f) return f.name;
  return f.number === undefined ? ref("enemy", f.id) : { ...ref("enemy", f.id), number: f.number };
};

/** One enemy → its name; a group → all the names. */
export function namesOf(enemies: readonly Enemy[]): Names {
  const [first, ...rest] = enemies.map(nameOf);
  return first !== undefined && rest.length === 0 ? first : enemies.map(nameOf);
}

/** Rejected action: state unchanged + one error message. */
export const fail = (state: GameState, message: Message): StepResult => ({ state, messages: [message] });
