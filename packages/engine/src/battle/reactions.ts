// The reaction skills the hero uses by themselves when an enemy attacks.

import { diceMost, rollDice } from "../dice";
import type { LessDamage, PassiveEffects, RollHarm } from "../effects/types";
import { effectDice, heroUser, NO_DICE, sentBackDice } from "../effects/utils";
import { lookup, type GameData } from "../game-data";
import { msg, nameOf, ref } from "../messages";
import type { Rng } from "../rng";
import type { KnownEffect } from "../skills/types";
import { knownEffects, skillUsesLeft, spendUses } from "../skills/utils";
import type { Enemy } from "../types";
import { canReact } from "./conditions";
import { saveOrHurt } from "./damage";
import type { Turn } from "./types";
import { isStanding, say, spend, withEffects } from "./utils";

/** The first effect of this kind the hero can react with now: their reaction is free, its skill has uses left, and it would help. */
export function readyReaction<K extends "lessDamage.hurt" | "roll.hurt">(game: GameData, turn: Turn, kind: K, helps: (effect: PassiveEffects[K]) => boolean): KnownEffect<PassiveEffects[K]> | undefined {
  if (!canReact(game, turn)) return undefined;
  return knownEffects(game, turn.character, kind).find(({ key, effect }) => skillUsesLeft(game, turn.character, turn, key) !== 0 && helps(effect));
}

/** The reaction is gone until the hero's next turn, and one use of its skill for the battle. */
export const react = (game: GameData, turn: Turn, key: string): Turn =>
  spend(withEffects(turn, { used: spendUses(game, turn.effects.used, lookup(game, "skills", key)) }), { reaction: false });

/**
 * Cutting Words: dice off the attack roll of an enemy that hits, only when the highest they roll would make it miss. Returns the
 * check with what is left of its bonus. A critical hit lands anyway, so it is never used on one.
 */
export function cutRoll<C extends { roll: number; bonus: number; ac: number }>(game: GameData, turn: Turn, enemy: Enemy, check: C, rng: Rng): { turn: Turn; check: C; missed: boolean } {
  const over = check.roll + check.bonus - check.ac;
  const diceOf = (effect: RollHarm) => effectDice(effect, heroUser(game, turn.character)) ?? NO_DICE;
  const cut = readyReaction(game, turn, "roll.hurt", (effect) => effect.dice !== undefined && diceMost(diceOf(effect)) > over);
  if (!cut) return { turn, check, missed: false };
  const less = rollDice(rng, diceOf(cut.effect));
  const spent = react(game, turn, cut.key);
  const left = skillUsesLeft(game, spent.character, spent, cut.key);
  const params = { hero: turn.character.name, skill: ref("skill", cut.key), attacker: nameOf(enemy), less, ...(left !== null && { left }) };
  return { turn: say(spent, msg("battle.skill.cut", params, "good")), check: { ...check, bonus: check.bonus - less }, missed: less > over };
}

/** Deflect Attacks took everything off a hit: it goes back to the enemy at `index`, when the skill can and there is a use to pay it. */
export function sendBack(game: GameData, before: Turn, { key, effect: { sendsBack } }: KnownEffect<LessDamage>, index: number, damageType: string | undefined, rng: Rng): Turn {
  const enemy = before.enemies[index];
  const c = before.character;
  if (!sendsBack || !enemy || !isStanding(before.enemies, index)) return before;
  const { save, dcStat, spends } = sendsBack;
  if (spends !== undefined && skillUsesLeft(game, c, before, spends) === 0) return before;
  const paid = spends === undefined ? before : withEffects(before, { used: spendUses(game, before.effects.used, lookup(game, "skills", spends)) });
  const left = spends === undefined ? null : skillUsesLeft(game, c, paid, spends);
  const params = { hero: c.name, skill: ref("skill", key), target: nameOf(enemy), ...(spends !== undefined && left !== null && { left, spent: ref("skill", spends) }) };
  return saveOrHurt(game, say(paid, msg("battle.skill.sendBack", params, "good")), index, { power: sentBackDice(sendsBack, heroUser(game, c)), save, dcStat, damageType, onSave: "none" }, rng);
}
