import { takeDamage } from "../character";
import { rollCheck } from "../checks";
import { formatDice, rollDice } from "../dice";
import { lookup, type GameData } from "../game-data";
import { fail, line, msg, ref } from "../messages";
import type { Rng } from "../rng";
import type { StepResult } from "../step/types";
import type { Character, GameState } from "../types";
import { giveReward } from "./rewards";
import type { Rewarded } from "./types";
import { featureChecks, featureHere, featureHurtDice, featureHurtMax, isWasted, rewardsFor, useUp } from "./utils";

/** Tries what there is in the room (see FeatureData) with one of its checks (default: its `check`), then its rewards or what a failure costs. */
export function tryFeature(game: GameData, state: GameState, c: Character, rng: Rng, chosen?: string): StepResult {
  const key = featureHere(game, state);
  if (key === null) return fail(state, line("error.noFeature", "error"));
  const { check: main, retry, hurt } = lookup(game, "features", key);
  const checkKey = chosen ?? main;
  if (!featureChecks(game, key).includes(checkKey)) return fail(state, line("error.noFeature", "error"));
  const feature = ref("feature", key);
  const hurtMax = featureHurtMax(game, c, key);
  if (hurt && c.hp <= hurtMax) return fail(state, msg("error.tooHurt", { hp: hurtMax }, "warn"));
  const rewards = rewardsFor(game, c, key);
  if (rewards.length > 0 && rewards.every((r) => isWasted(game, c, r))) return fail(state, msg("feature.manaFull", { feature }, "warn"));

  const { success, ...check } = rollCheck(game, c, checkKey, rng);
  if (!success) {
    const after = retry ? state : useUp(state);
    if (!hurt) return { state: after, messages: [msg("feature.fail", { feature, ...check }, "bad")] };
    const rolled = featureHurtDice(game, c, key);
    const damage = rollDice(rng, rolled);
    const message = msg("feature.hurt", { feature, damage, ...check, dice: formatDice(rolled), diceRoll: damage }, "bad");
    return { state: { ...after, character: takeDamage(c, damage) }, messages: [message] };
  }

  const opened: Rewarded = { character: c, messages: [msg("feature.success", { feature, ...check }, "good")] };
  const { character, messages } = rewards.reduce((got, reward) => {
    const next = giveReward(game, got.character, feature, reward, rng);
    return { character: next.character, messages: [...got.messages, ...next.messages] };
  }, opened);
  return { state: { ...useUp(state), character }, messages };
}
