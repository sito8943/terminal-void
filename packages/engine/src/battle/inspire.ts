// The die the hero keeps for a d20 that fails (D&D's Bardic Inspiration).

import { diceMost, rollDice } from "../dice";
import type { GameData } from "../game-data";
import { msg, ref } from "../messages";
import type { Rng } from "../rng";
import type { AttackOutcome, Turn } from "./types";
import { say, withEffects } from "./utils";

/**
 * A d20 of the hero that has failed, short of `target`: the die they keep, if they have one and its best roll would be enough, is
 * rolled and added to the bonus.
 */
export function inspire<C extends { roll: number; bonus: number }>(turn: Turn, check: C, target: number, rng: Rng): { turn: Turn; check: C; passed: boolean } {
  const { inspired } = turn.effects;
  const short = target - check.roll - check.bonus;
  if (!inspired || diceMost(inspired.dice) < short) return { turn, check, passed: false };
  const more = rollDice(rng, inspired.dice);
  const spent = say(withEffects(turn, { inspired: null }), msg("battle.skill.inspired", { hero: turn.character.name, skill: ref("skill", inspired.skill), more }, "good"));
  return { turn: spent, check: { ...check, bonus: check.bonus + more }, passed: more >= short };
}

/** The same for an attack roll of the hero: a miss may become a hit. A fumble misses anyway. */
export function inspireAttack({ rules }: GameData, turn: Turn, { check, result }: AttackOutcome, rng: Rng): AttackOutcome & { turn: Turn } {
  if (result !== "miss" || check.roll <= rules.fumbleRoll) return { turn, check, result };
  const helped = inspire(turn, check, check.ac, rng);
  return { turn: helped.turn, check: helped.check, result: helped.passed ? "hit" : result };
}
