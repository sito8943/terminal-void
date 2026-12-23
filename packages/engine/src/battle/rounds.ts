// Turn order. The state only ever stops on the hero's turn: ending it plays every enemy's turn until it comes back.

import { SKILL_KEYS } from "../data";
import { msg, nameOf } from "../messages";
import type { Rng } from "../rng";
import { skillError } from "../skills";
import { maxHp } from "../stats";
import type { BattlePhase, Combatant, GameState } from "../types";
import type { StepResult } from "../step/types";
import { FULL_BUDGET } from "./constants";
import { enemyTurn } from "./enemies";
import { resolve } from "./outcome";
import type { Advantage, BattleIntro, Turn } from "./types";
import { firstAlive, goesOn, rollD20, say, show, withEffects } from "./utils";

/** Everyone rolls d20 + initiative and acts from high to low; on ties the hero goes first. Surprised ones roll with disadvantage. */
export function rollInitiative(turn: Turn, surprised: BattleIntro["surprised"], rng: Rng): Turn {
  const { character: c, enemies } = turn;
  const roll = (who: Combatant, name: ReturnType<typeof nameOf>, bonus: number, advantage: Advantage) => ({ who, name, bonus, ...rollD20(rng, advantage) });
  const rolls = [
    roll("hero", c.name, c.stats.initiative, surprised === "hero" ? -1 : 0),
    ...enemies.map((e, i) => roll(i, nameOf(e), e.initiative, surprised === "enemies" ? -1 : 0)),
  ].sort((a, b) => b.roll + b.bonus - (a.roll + a.bonus));
  const rolled = rolls.reduce((t, { who: _, ...r }) => say(t, msg("battle.initiative", r)), turn);
  return { ...show(rolled, msg("battle.order", { names: rolls.map((r) => r.name) })), order: rolls.map((r) => r.who) };
}

const enemyTurns = (turn: Turn, who: readonly Combatant[], rng: Rng): Turn =>
  who.reduce((t, w) => (w !== "hero" && goesOn(t) ? enemyTurn(t, w, rng) : t), turn);

/** The hero's turn starts: everything is available again and the shield goes down. */
const heroTurn = (turn: Turn): Turn => {
  const ready = { ...withEffects(turn, { shielded: false, aiming: false }), budget: FULL_BUDGET };
  return goesOn(ready) ? show(ready, msg("battle.turn", { hero: turn.character.name })) : ready;
};

/** First round: whoever rolled more than the hero acts. */
export const openRound = (turn: Turn, rng: Rng): Turn => heroTurn(enemyTurns(turn, turn.order.slice(0, turn.order.indexOf("hero")), rng));

/** The enemies after the hero act, then the ones before, already in the next round. */
export function passTurn(turn: Turn, rng: Rng): Turn {
  const hero = turn.order.indexOf("hero");
  const later = enemyTurns(withEffects(turn, { aiming: false }), turn.order.slice(hero + 1), rng);
  return heroTurn(enemyTurns(later, turn.order.slice(0, hero), rng));
}

/** There is still something worth choosing this turn. */
export function canAct({ character: c, enemies, order, budget, effects }: Turn): boolean {
  if (budget.actions > 0 || budget.attacks > 0) return true;
  const battle: BattlePhase = { kind: "battle", enemies, order, budget, effects };
  if (budget.bonus && c.hp < maxHp(c.stats, c.level) && c.inventory.some((i) => i.type === "potion")) return true;
  return SKILL_KEYS.some((k) => skillError(c, battle, k, firstAlive(enemies)) === null);
}

/** After a move: the turn passes by itself when nothing is left to do. */
export const afterMove = (state: GameState, turn: Turn, rng: Rng): StepResult =>
  resolve(state, goesOn(turn) && !canAct(turn) ? passTurn(turn, rng) : turn);
