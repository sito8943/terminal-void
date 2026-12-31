import { giveRewards } from "../features/rewards";
import type { GameData } from "../game-data";
import { entryOf } from "../game-data";
import { fail, line, msg, ref } from "../messages";
import { nameFor } from "../names";
import { advanceQuests, doneQuests, handIn, nextOffer, questsOf } from "../quests/quests";
import { createRng, randInt, type Rng } from "../rng";
import type { StepResult } from "../step/types";
import type { Character, GameState } from "../types";

/** The ids of the NPCs that stand in a room, in the order of the game's file. */
export const npcsIn = (game: GameData, room: string): string[] => Object.entries(game.npcs ?? {}).filter(([, npc]) => npc.room === room).map(([id]) => id);

/** A number from a text, always the same one (FNV-1a). */
function hashOf(text: string): number {
  let hash = 0x811c9dc5;
  for (const char of text) hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193) >>> 0;
  return hash;
}

/** The name the dictionary gives an NPC: picked from its id, so it is the same every time. Undefined if the NPC or a name is missing. */
export function npcName(game: GameData, id: string): string | undefined {
  const npc = entryOf(game.npcs ?? {}, id);
  return npc && nameFor(game, npc.race, npc.gender, createRng(hashOf(id)));
}

/** What the NPC says about quests, or else its usual line (`after`, once every quest it gives is done). */
function answer(game: GameData, state: GameState, rng: Rng, id: string, quiet: boolean): StepResult {
  const who = ref("npc", id);
  const offered = nextOffer(game, state, id);
  if (offered !== undefined) {
    return { state: { ...state, offer: { npc: id, quest: offered } }, messages: [msg("quest.offer", { npc: who, quest: ref("quest", offered) }, "info")] };
  }
  // It just spoke for a quest objective: no more to say.
  if (quiet) return { state, messages: [] };
  const own = questsOf(game, id);
  const active = own.find((quest) => entryOf(state.quests ?? {}, quest));
  if (active !== undefined) return { state, messages: [msg("quest.reminder", { npc: who, quest: ref("quest", active) }, "info")] };
  const done = own.length > 0 && own.every((quest) => doneQuests(state).includes(quest));
  return { state, messages: [msg(done ? "npc.after" : "npc.talk", { npc: who, roll: randInt(rng, 0, 999999) }, "info")] };
}

/**
 * Talks to an NPC in the hero's room: the objectives that ask for this talk are met, then its ready quests are handed in, then it
 * offers a quest, or (when nothing of that happened) reminds of one or says a line (the UI picks it with `roll`), and, the first time, it gives what it gives.
 */
export function talk(game: GameData, state: GameState, c: Character, rng: Rng, id: string): StepResult {
  const npc = entryOf(game.npcs ?? {}, id);
  if (!npc || npc.room !== state.room) return fail(state, line("error.noNpc", "error"));
  const met = advanceQuests(game, state, c, { kind: "talk", npc: id }, rng);
  const handed = handIn(game, met.state, met.state.character ?? c, id, rng);
  const said = answer(game, handed.state, rng, id, met.messages.length > 0 || handed.messages.length > 0);
  const messages = [...met.messages, ...handed.messages, ...said.messages];
  const given = said.state.given ?? [];
  if (!npc.gives || given.includes(id)) return { state: said.state, messages };

  const gift = giveRewards(game, said.state.character ?? c, ref("npc", id), npc.gives, rng);
  return { state: { ...said.state, character: gift.character, given: [...given, id] }, messages: [...messages, ...gift.messages] };
}
