// Hurting enemies, and what the hero earns the moment one falls.

import { addDefeated, gainXp, winLegendary } from "../character";
import type { GameData } from "../game-data";
import { line, msg, nameOf, ref } from "../messages";
import { levelUpMessages } from "../progress";
import type { Enemy } from "../types";
import type { Turn } from "./types";
import { say, show, withEffects } from "./utils";

/** Takes HP from the enemy at `index` and wakes it up. If it falls, the hero is rewarded at once. */
export function hurtEnemy(game: GameData, turn: Turn, index: number, damage: number): Turn {
  const enemy = turn.enemies[index];
  if (!enemy || enemy.hp <= 0 || damage <= 0) return turn;
  const hurt = { ...enemy, hp: Math.max(enemy.hp - damage, 0) };
  const next = { ...turn, enemies: turn.enemies.map((e, i) => (i === index ? hurt : e)) };
  if (hurt.hp <= 0) return reward(game, show(next, msg("battle.victory", { enemy: nameOf(enemy) }, "good")), enemy);
  if (!turn.effects.asleep[index]) return next;
  return say(withEffects(next, { asleep: { ...turn.effects.asleep, [index]: false } }), msg("battle.wakes", { enemy: nameOf(enemy) }));
}

/** XP, gold and, for a boss, its weapon and title. Theirs to keep even if the hero then loses or flees. */
function reward(game: GameData, turn: Turn, enemy: Enemy): Turn {
  const { xpReward: xp, goldReward: gold } = enemy;
  const before = turn.character;
  const leveled = gainXp(game, before, xp);
  const winner = addDefeated({ ...leveled, gold: leveled.gold + gold }, enemy.id);
  const prize = enemy.boss ? winLegendary(game, winner) : null;
  return show(
    { ...turn, character: prize?.character ?? winner },
    msg("battle.rewards", { xp, gold }, "good"),
    ...levelUpMessages(game, before, winner),
    ...(prize ? [msg("boss.loot", { weapon: ref("weapon", prize.weapon.id) }, "good")] : []),
    ...(enemy.boss ? [line("boss.title", "good")] : []),
  );
}
