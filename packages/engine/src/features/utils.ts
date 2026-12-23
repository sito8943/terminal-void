import { lookup, type GameData, type RoomFeature } from "../game-data";
import { dice } from "../dice";
import { halfLevel } from "../stats";
import type { Character, Dice, GameState } from "../types";

/** The chest or inscription of the current room, or null if there is none or it is used up. */
export const featureHere = (game: GameData, state: GameState): RoomFeature | null =>
  state.searched.includes(state.room) ? null : (lookup(game, "rooms", state.room).feature ?? null);

/** Marks the current room's chest or inscription as used up. */
export const useUp = (state: GameState): GameState => ({ ...state, searched: [...state.searched, state.room] });

/** HP lost on each failed try to force a chest. */
export const chestHurtDice = (game: GameData, c: Character): Dice => dice(halfLevel(c.level), game.rules.chestHurtSides);

/** The most a failed try can cost; the hero needs more HP than this to try, so a chest never kills. */
export const chestHurtMax = (game: GameData, c: Character): number => halfLevel(c.level) * game.rules.chestHurtSides;
