import { CHEST_HURT_EXTRA_DICE, CHEST_HURT_SIDES, ROOMS, type RoomFeature } from "../data";
import { dice } from "../dice";
import type { Character, Dice, GameState } from "../types";

/** The chest or inscription of the current room, or null if there is none or it is used up. */
export const featureHere = (state: GameState): RoomFeature | null =>
  state.searched.includes(state.room) ? null : (ROOMS[state.room].feature ?? null);

/** Marks the current room's chest or inscription as used up. */
export const useUp = (state: GameState): GameState => ({ ...state, searched: [...state.searched, state.room] });

/** HP lost on each failed try to force a chest. */
export const chestHurtDice = (c: Character): Dice => dice(c.level + CHEST_HURT_EXTRA_DICE, CHEST_HURT_SIDES);

/** The most a failed try can cost; the hero needs more HP than this to try, so a chest never kills. */
export const chestHurtMax = (c: Character): number => (c.level + CHEST_HURT_EXTRA_DICE) * CHEST_HURT_SIDES;
