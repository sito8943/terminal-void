// The spells enemies cast: which one, what it costs, and the hero's answer.

import type { Effect } from "../effects/types";
import { isUsed, toOf } from "../effects/moments";
import { lookup, type GameData } from "../game-data";
import { msg, nameOf } from "../messages";
import type { Rng } from "../rng";
import type { Enemy } from "../types";
import { keepFocus, wasHurt } from "./concentration";
import { canRun, heroHas } from "./conditions";
import { enemyEffects, type EnemyMove } from "./enemyEffects";
import { heroAnswer } from "./hero";
import { heroImmune } from "./landing";
import { isStopped } from "./reactions";
import { roomFor } from "./summon";
import type { Turn } from "./types";
import { say } from "./utils";

/** Whether this effect of a spell is for the hero and would do something to them now: hurt them, make them run, or leave a condition they don't have and can get. */
const worksOnHero = (game: GameData, turn: Turn, effect: Effect): boolean =>
  isUsed(effect) && (effect.do === "damage" || (effect.do === "runAway" && canRun(game, turn, "hero")) || (effect.do === "condition" && toOf(effect) !== "self" && !heroHas(turn, effect.condition) && !heroImmune(game, turn, effect.condition)));

/** The first spell the enemy can cast at the hero now: not a reaction, nor on itself, nor one the shield that is up stops, with the MP for it, and something for it to do. */
export function readySpell(game: GameData, turn: Turn, enemy: Enemy): string | undefined {
  return enemy.spells?.find((key) => {
    const { reaction, afterHit, effects, cost, hp = 0 } = lookup(game, "spells", key);
    const calls = effects.some((effect) => effect.do === "summon");
    return !reaction && !afterHit && !isStopped(game, turn, key) && !(calls && roomFor(turn) === 0) && (enemy.mp ?? 0) >= cost && enemy.hp > hp && effects.some((effect) => worksOnHero(game, turn, effect));
  });
}

/** After something an enemy did: a hero who was hurt may lose the spell they keep up, and may answer it once. */
export function answered(game: GameData, before: Turn, after: Turn, index: number, rng: Rng): Turn {
  const turn = keepFocus(game, before, after, rng);
  return wasHurt(before, turn) ? heroAnswer(game, turn, index, rng) : turn;
}

/** The enemy at `index` casts a spell (see readySpell): pays the MP and HP (not when `free`, from a mechanic), and it does what it does. */
export function enemySpell(game: GameData, { turn: before, budget }: EnemyMove, index: number, key: string, rng: Rng, free = false): EnemyMove {
  const enemy = before.enemies[index];
  if (!enemy) return { turn: before, budget };
  const spell = lookup(game, "spells", key);
  const [cost, hp] = free ? [0, 0] : [spell.cost, spell.hp ?? 0];
  const paid: Turn = { ...before, enemies: before.enemies.map((e, i) => (i === index ? { ...e, mp: Math.max((e.mp ?? 0) - cost, 0), hp: e.hp - hp } : e)) };
  const said = hp ? say(paid, msg("battle.paysHp", { hero: nameOf(enemy), hp }, "good")) : paid;
  // What could be for an ally is for the hero's side: an enemy casts at the hero.
  const effects = spell.effects.filter((effect) => isUsed(effect) && toOf(effect) !== "ally");
  const done = enemyEffects(game, { turn: said, budget }, index, { ref: "spell", id: key }, effects, rng);
  return { ...done, turn: answered(game, before, done.turn, index, rng) };
}
