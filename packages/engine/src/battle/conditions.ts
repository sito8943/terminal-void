import { raceOf } from "../character";
import { d20 } from "../dice";
import type { GameData } from "../game-data";
import { msg, nameOf } from "../messages";
import type { Rng } from "../rng";
import type { EffectOf } from "../skills/types";
import { enemySave, heroSave, proficiency, statModifier, statScore } from "../stats";
import type { Condition, ConditionHit } from "../types";
import { CONDITION_TURNS, HELD_FAILS } from "./constants";
import type { Advantage, ConditionSave, Turn } from "./types";
import { say, withEffects } from "./utils";

/** D&D's base of a DC worked out from a stat: 8 + its modifier + proficiency. */
const DC_BASE = 8;

/** Advantage and disadvantage together cancel, as in D&D. */
export function combine(...all: Advantage[]): Advantage {
  const up = all.includes(1);
  const down = all.includes(-1);
  if (up === down) return 0;
  return up ? 1 : -1;
}

export const heroHas = (turn: Turn, condition: Condition): boolean => turn.effects.heroConditions.includes(condition);

export const enemyHas = (turn: Turn, index: number, condition: Condition): boolean => (turn.effects.conditions[index] ?? []).includes(condition);

/**
 * What conditions do to one attack: a prone attacker attacks worse; a prone target is easier to hit up close, harder from afar;
 * a paralyzed one is easier to hit.
 */
export const conditionAdvantage = (attacker: readonly Condition[], target: readonly Condition[], ranged: boolean): Advantage => {
  const prone: Advantage = ranged ? -1 : 1;
  return combine(attacker.includes("prone") ? -1 : 0, target.includes("prone") ? prone : 0, target.includes("paralyzed") ? 1 : 0);
};

/** Up close, a hit on a paralyzed one is critical. */
export const isHeldUpClose = (target: readonly Condition[], ranged: boolean): boolean => target.includes("paralyzed") && !ranged;

/** A paralyzed hero takes no reactions. */
export const canReact = (turn: Turn): boolean => turn.effects.reactions && turn.budget.reaction && !heroHas(turn, "paralyzed");

const withHero = (turn: Turn, condition: Condition, on: boolean, ends?: ConditionSave): Turn => {
  const rest = turn.effects.heroConditions.filter((c) => c !== condition);
  const { [condition]: _, ...saves } = turn.effects.heroSaves;
  return withEffects(turn, { heroConditions: on ? [...rest, condition] : rest, heroSaves: on && ends ? { ...saves, [condition]: ends } : saves });
};

const withEnemy = (turn: Turn, index: number, condition: Condition, on: boolean): Turn => {
  const rest = (turn.effects.conditions[index] ?? []).filter((c) => c !== condition);
  return withEffects(turn, { conditions: { ...turn.effects.conditions, [index]: on ? [...rest, condition] : rest } });
};

/** At the start of their turn a prone hero stands up (D&D: half their movement, which there is none of here). */
export function heroStandsUp(turn: Turn): Turn {
  if (!heroHas(turn, "prone")) return turn;
  return say(withHero(turn, "prone", false), msg("battle.condition.end", { target: turn.character.name, condition: "prone" }));
}

/** The same for the enemy at `index`. */
export function enemyStandsUp(turn: Turn, index: number): Turn {
  const enemy = turn.enemies[index];
  if (!enemy || !enemyHas(turn, index, "prone")) return turn;
  return say(withEnemy(turn, index, "prone", false), msg("battle.condition.end", { target: nameOf(enemy), condition: "prone" }));
}

/** A hit that may leave a condition on the hero (the wolf's Bite): they save against it. */
export function hitHero(game: GameData, turn: Turn, { condition, save, dc }: ConditionHit, rng: Rng): Turn {
  const c = turn.character;
  const immune = raceOf(game, c.race)?.conditionImmunities ?? [];
  if (c.hp <= 0 || heroHas(turn, condition) || immune.includes(condition)) return turn;
  const bonus = heroSave(game, c, save);
  const roll = d20(rng);
  const params = { target: c.name, condition, roll, bonus, dc };
  // A paralyzed hero fails STR and DEX saves.
  const fails = heroHas(turn, "paralyzed") && HELD_FAILS.includes(save);
  if (!fails && roll + bonus >= dc) return say(turn, msg("battle.condition.resist", params, "good"));
  return say(withHero(turn, condition, true, { save, dc, turns: 0 }), msg("battle.condition.gain", params, "bad"));
}

/** A paralyzed hero's turn: nothing but the save at its end, which frees them; after CONDITION_TURNS it ends anyway. */
export function heldTurn(game: GameData, turn: Turn, rng: Rng): Turn {
  const c = turn.character;
  const ends = turn.effects.heroSaves.paralyzed;
  if (!ends) return withHero(turn, "paralyzed", false);
  const bonus = heroSave(game, c, ends.save);
  const roll = d20(rng);
  const turns = ends.turns + 1;
  const params = { target: c.name, condition: "paralyzed" as const, roll, bonus, dc: ends.dc };
  if (roll + bonus >= ends.dc || turns >= CONDITION_TURNS) return say(withHero(turn, "paralyzed", false), msg("battle.condition.end", params, "good"));
  return say(withHero(turn, "paralyzed", true, { ...ends, turns }), msg("battle.condition.stays", params, "bad"));
}

/** The hero shoves the enemy at `index` (D&D 2024): it saves with its best of `saves` against 8 + the stat's modifier + proficiency. */
export function shove(game: GameData, turn: Turn, { condition, stat, saves }: EffectOf<"shove">, index: number, rng: Rng): Turn {
  const enemy = turn.enemies[index];
  if (!enemy || enemy.hp <= 0 || enemy.conditionImmunities?.includes(condition)) return turn;
  const c = turn.character;
  const dc = DC_BASE + statModifier(statScore(game, c, stat)) + proficiency(game, c.level);
  const bonus = Math.max(...saves.map((key) => enemySave(game, enemy, key)));
  const roll = d20(rng);
  const params = { target: nameOf(enemy), condition, roll, bonus, dc };
  if (roll + bonus >= dc) return say(turn, msg("battle.condition.resist", params, "warn"));
  return say(withEnemy(turn, index, condition, true), msg("battle.condition.gain", params, "good"));
}
