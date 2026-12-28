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

/**
 * How a fighter is named in messages: the hero by name, enemies by translatable id (and number in groups). A sparring opponent
 * by its own name, or, with none, by what it is (a `fighter` ref: race and class).
 */
export const nameOf = (f: Character | Enemy): string | Ref => {
  if ("name" in f) return f.name;
  if (f.hero) return f.hero.name ?? { ...ref("fighter", f.hero.class), ...(f.hero.race && { race: f.hero.race }), ...(f.hero.gender && { gender: f.hero.gender }) };
  return f.number === undefined ? ref("enemy", f.id) : { ...ref("enemy", f.id), number: f.number };
};

/** One enemy → its name; a group → all the names. */
export function namesOf(enemies: readonly Enemy[]): Names {
  const [first, ...rest] = enemies.map(nameOf);
  return first !== undefined && rest.length === 0 ? first : enemies.map(nameOf);
}

/** Rejected action: state unchanged + one error message. */
export const fail = (state: GameState, message: Message): StepResult => ({ state, messages: [message] });
