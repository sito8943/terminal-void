import { canReceive, createItem, gainXp, receive, restoreMp } from "../character";
import { d20, dice, formatDice, rollDice } from "../dice";
import type { FeatureReward, GameData } from "../game-data";
import { msg, ref } from "../messages";
import { levelUpMessages } from "../progress";
import type { Rng } from "../rng";
import { halfLevel, xpToNextLevel } from "../stats";
import type { Character, Name } from "../types";
import type { Rewarded } from "./types";

type RewardOf<K extends FeatureReward["do"]> = Extract<FeatureReward, { do: K }>;

function loot(game: GameData, c: Character, feature: Name, reward: RewardOf<"loot">, rng: Rng): Rewarded {
  const item = createItem(game, reward.item);
  // A weapon the hero has no use for is gold instead.
  if (d20(rng) >= reward.itemFrom && canReceive(c, item)) {
    return { character: receive(c, item), messages: [msg("feature.item", { feature, item: ref("item", item.id) }, "warn")] };
  }
  const gold = rollDice(rng, reward.gold);
  const character = { ...c, gold: c.gold + gold };
  const params = { feature, gold, total: character.gold, dice: formatDice(reward.gold), diceRoll: gold };
  return { character, messages: [msg("feature.gold", params, "warn")] };
}

function mana(game: GameData, c: Character, feature: Name, reward: RewardOf<"mana">, rng: Rng): Rewarded {
  const rolled = dice(halfLevel(c.level), reward.sides);
  const diceRoll = rollDice(rng, rolled);
  const character = restoreMp(game, c, diceRoll);
  const params = { feature, mp: character.mp - c.mp, dice: formatDice(rolled), diceRoll };
  return { character, messages: [msg("feature.mana", params, "good")] };
}

function experience(game: GameData, c: Character, feature: Name, reward: RewardOf<"xp">): Rewarded {
  const needed = xpToNextLevel(game, c.level);
  const xp = Number.isFinite(needed) ? Math.floor(needed * reward.share) : 0;
  const character = gainXp(game, c, xp);
  return { character, messages: [msg("feature.xp", { feature, xp }, "good"), ...levelUpMessages(game, c, character)] };
}

export function giveReward(game: GameData, c: Character, feature: Name, reward: FeatureReward, rng: Rng): Rewarded {
  switch (reward.do) {
    case "loot":
      return loot(game, c, feature, reward, rng);
    case "mana":
      return mana(game, c, feature, reward, rng);
    case "xp":
      return experience(game, c, feature, reward);
  }
}
