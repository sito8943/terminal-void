import { lookup, type FeatureReward, type GameData } from "../game-data";
import { dice } from "../dice";
import { isCaster } from "../spells";
import { halfLevel, maxMp } from "../stats";
import type { Character, Dice, GameState } from "../types";

/** What there is to try in the current room, or null if there is nothing or it is used up. */
export const featureHere = (game: GameData, state: GameState): string | null =>
  state.searched.includes(state.room) ? null : (lookup(game, "rooms", state.room).feature ?? null);

/** The checks that try a feature: its `check`, then its `orChecks`. */
export function featureChecks(game: GameData, key: string): readonly string[] {
  const { check, orChecks = [] } = lookup(game, "features", key);
  return [check, ...orChecks];
}

/** Marks the current room's feature as used up. */
export const useUp = (state: GameState): GameState => ({ ...state, searched: [...state.searched, state.room] });

/** HP lost on each failed try (nothing for features that don't hurt). */
export function featureHurtDice(game: GameData, c: Character, key: string): Dice {
  const { hurt } = lookup(game, "features", key);
  return hurt ? dice(halfLevel(c.level), hurt.sides) : dice(0, 0);
}

/** The most a failed try can cost; the hero needs more HP than this to try, so a feature never kills. */
export function featureHurtMax(game: GameData, c: Character, key: string): number {
  const { count, sides } = featureHurtDice(game, c, key);
  return count * sides;
}

/** The ones meant for this hero: their kind (casters or others) and their class. */
export function rewardsMeantFor(game: GameData, c: Character, rewards: readonly FeatureReward[]): FeatureReward[] {
  const kind = isCaster(game, c) ? "casters" : "others";
  return rewards.filter((r) => (r.only === undefined || r.only === kind) && (r.classes === undefined || r.classes.includes(c.stats.id)));
}

/** The rewards of a feature this hero would get. */
export const rewardsFor = (game: GameData, c: Character, key: string): FeatureReward[] => rewardsMeantFor(game, c, lookup(game, "features", key).rewards);

/** It would give this hero nothing right now (MP that is already full). */
export const isWasted = (game: GameData, c: Character, reward: FeatureReward): boolean =>
  reward.do === "mana" && c.mp >= maxMp(game, c.stats, c.level);
