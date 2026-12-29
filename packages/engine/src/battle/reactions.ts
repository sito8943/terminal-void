// The reaction skills the hero uses by themselves when an enemy attacks.

import { rollDice } from "../dice";
import type { GameData } from "../game-data";
import { msg, nameOf, ref } from "../messages";
import type { Rng } from "../rng";
import type { EffectOf, KnownEffect, SkillEffectKind } from "../skills/types";
import { knownEffects, skillUsesLeft } from "../skills/utils";
import type { Dice, Enemy } from "../types";
import { canReact } from "./conditions";
import type { Turn } from "./types";
import { say, spend, withEffects } from "./utils";

/** The first block of this kind the hero can react with now: their reaction is free, its skill has uses left, and it would help. */
export function readyReaction<K extends SkillEffectKind>(game: GameData, turn: Turn, kind: K, helps: (effect: EffectOf<K>) => boolean = () => true): KnownEffect<K> | undefined {
  if (!canReact(game, turn)) return undefined;
  return knownEffects(game, turn.character, kind).find(({ key, effect }) => skillUsesLeft(game, turn, key) !== 0 && helps(effect));
}

/** The reaction is gone until the hero's next turn, and one use of its skill for the battle. */
export function react(turn: Turn, key: string): Turn {
  const { used } = turn.effects;
  return spend(withEffects(turn, { used: { ...used, [key]: (used[key] ?? 0) + 1 } }), { reaction: false });
}

const highest = ({ count, sides, bonus }: Dice): number => count * sides + bonus;

/**
 * Cutting Words: dice off the attack roll of an enemy that hits, only when the highest they roll would make it miss. Returns the
 * check with what is left of its bonus. A critical hit lands anyway, so it is never used on one.
 */
export function cutRoll<C extends { roll: number; bonus: number; ac: number }>(game: GameData, turn: Turn, enemy: Enemy, check: C, rng: Rng): { turn: Turn; check: C; missed: boolean } {
  const over = check.roll + check.bonus - check.ac;
  const cut = readyReaction(game, turn, "cutRoll", ({ dice }) => highest(dice) > over);
  if (!cut) return { turn, check, missed: false };
  const less = rollDice(rng, cut.effect.dice);
  const spent = react(turn, cut.key);
  const left = skillUsesLeft(game, spent, cut.key);
  const params = { hero: turn.character.name, skill: ref("skill", cut.key), attacker: nameOf(enemy), less, ...(left !== null && { left }) };
  return { turn: say(spent, msg("battle.skill.cut", params, "good")), check: { ...check, bonus: check.bonus - less }, missed: less > over };
}
