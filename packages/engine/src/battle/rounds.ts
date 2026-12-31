// Turn order. The state only ever stops on the hero's turn: ending it plays every enemy's turn until it comes back.

import type { GameData } from "../game-data";
import { canUseItem } from "../inventory/utils";
import { msg, nameOf } from "../messages";
import type { Rng } from "../rng";
import { attacksLeft } from "../effects";
import { skillError } from "../skills";
import { spellError } from "../spells";
import { enemyInitiative, heroInitiative } from "../stats";
import type { BattlePhase, Combatant, GameState } from "../types";
import type { StepResult } from "../step/types";
import { FULL_BUDGET } from "./constants";
import { conditionsAtStart } from "./turnStart";
import { enemyTurn } from "./enemies";
import { heroRegenerates } from "./regeneration";
import { linger } from "./heroEffects";
import { resolve } from "./outcome";
import type { Advantage, BattleIntro, Turn } from "./types";
import { firstAlive, goesOn, rollD20, say, show, withEffects } from "./utils";

/** Everyone rolls d20 + initiative and acts from high to low; on ties the hero goes first. Surprised ones roll with disadvantage. */
export function rollInitiative(game: GameData, turn: Turn, surprised: BattleIntro["surprised"], rng: Rng): Turn {
  const { character: c, enemies } = turn;
  const roll = (who: Combatant, name: ReturnType<typeof nameOf>, bonus: number, advantage: Advantage) => {
    const d = rollD20(game, rng, advantage);
    return { who, params: { name, ...d, bonus: bonus + (d.flat ?? 0) } };
  };
  const rolls = [
    roll("hero", c.name, heroInitiative(game, c), surprised === "hero" ? -1 : 0),
    ...enemies.map((e, i) => roll(i, nameOf(e), enemyInitiative(game, e), surprised === "enemies" ? -1 : 0)),
  ].toSorted((a, b) => b.params.roll + b.params.bonus - (a.params.roll + a.params.bonus));
  const rolled = rolls.reduce((t, { params }) => say(t, msg("battle.initiative", params)), turn);
  return { ...show(rolled, msg("battle.order", { names: rolls.map((r) => r.params.name) })), order: rolls.map((r) => r.who) };
}

const enemyTurns = (game: GameData, turn: Turn, who: readonly Combatant[], rng: Rng): Turn =>
  who.reduce((t, w) => (w !== "hero" && goesOn(t) ? linger(game, enemyTurn(game, t, w, rng), w, rng) : t), turn);

/** The hero's turn starts: everything is available again and the shield goes down. Asleep, it passes by itself. */
function heroTurn(game: GameData, turn: Turn, rng: Rng): Turn {
  const ready = { ...withEffects(turn, { shield: 0, ...(turn.effects.shieldSpell && { shieldSpell: null }), aiming: false }), budget: FULL_BUDGET };
  if (!goesOn(ready)) return ready;
  // What its race gives back, then its conditions: their damage, the ones that end now, the saves. Paralyzed or asleep, the turn is lost.
  const { turn: started, skips } = conditionsAtStart(game, heroRegenerates(game, ready), "hero", rng);
  if (started.character.hp <= 0) return started;
  if (skips) return passTurn(game, started, rng);
  return show(started, msg("battle.turn", { hero: turn.character.name }));
}

/** First round: whoever rolled more than the hero acts. */
export const openRound = (game: GameData, turn: Turn, rng: Rng): Turn => heroTurn(game, enemyTurns(game, turn, turn.order.slice(0, turn.order.indexOf("hero")), rng), rng);

/** The enemies after the hero act, then the ones before, already in the next round. */
export function passTurn(game: GameData, turn: Turn, rng: Rng): Turn {
  const hero = turn.order.indexOf("hero");
  const later = enemyTurns(game, withEffects(turn, { aiming: false }), turn.order.slice(hero + 1), rng);
  const next = withEffects(later, { round: later.effects.round + 1 });
  return heroTurn(game, enemyTurns(game, next, turn.order.slice(0, hero), rng), rng);
}

/** There is still something worth choosing this turn. */
export function canAct(game: GameData, { character: c, enemies, order, budget, effects }: Turn): boolean {
  if (attacksLeft(budget) > 0) return true;
  const battle: BattlePhase = { kind: "battle", enemies, order, budget, effects };
  if (budget.bonus && c.inventory.some((i) => i.type === "potion" && canUseItem(game, c, i))) return true;
  // At the first one standing, or at themselves.
  return ([firstAlive(enemies), "hero"] as const).some((target) => Object.keys(game.skills).some((k) => skillError(game, c, battle, k, target) === null) || Object.keys(game.spells).some((k) => spellError(game, c, battle, k, target) === null));
}

/** After a move: the turn passes by itself when nothing is left to do. */
export const afterMove = (game: GameData, state: GameState, turn: Turn, rng: Rng): StepResult =>
  resolve(game, state, goesOn(turn) && !canAct(game, turn) ? passTurn(game, turn, rng) : turn, rng);
