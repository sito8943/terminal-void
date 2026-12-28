import { isWasted } from "../features/utils";
import { giveReward } from "../features/rewards";
import type { Rewarded } from "../features/types";
import type { GameData } from "../game-data";
import { entryOf } from "../game-data";
import { fail, line, msg, ref } from "../messages";
import { nameFor } from "../names";
import { createRng, randInt, type Rng } from "../rng";
import { isCaster } from "../spells";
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

/** Talks to an NPC in the hero's room: a line (the UI picks it with `roll`) and, the first time, what it gives. */
export function talk(game: GameData, state: GameState, c: Character, rng: Rng, id: string): StepResult {
  const npc = entryOf(game.npcs ?? {}, id);
  if (!npc || npc.room !== state.room) return fail(state, line("error.noNpc", "error"));
  const who = ref("npc", id);
  const said = msg("npc.talk", { npc: who, roll: randInt(rng, 0, 999999) }, "info");
  const given = state.given ?? [];
  if (!npc.gives || given.includes(id)) return { state, messages: [said] };

  const kind = isCaster(game, c) ? "casters" : "others";
  const rewards = npc.gives.filter((r) => (r.only === undefined || r.only === kind) && !isWasted(game, c, r));
  const start: Rewarded = { character: c, messages: [said] };
  const { character, messages } = rewards.reduce((got, reward) => {
    const next = giveReward(game, got.character, who, reward, rng);
    return { character: next.character, messages: [...got.messages, ...next.messages] };
  }, start);
  return { state: { ...state, character, given: [...given, id] }, messages };
}
