// Hurting enemies, and what the hero earns the moment one falls.

import { addDefeated, gainXp } from "../character";
import { defend, healingOf, type Defended } from "../damage";
import type { GameData } from "../game-data";
import { line, msg, nameOf, ref } from "../messages";
import { levelUpMessages } from "../progress";
import type { Rng } from "../rng";
import type { Enemy, Item, Message, Tone } from "../types";
import { collectDrops } from "./drops";
import type { Turn } from "./types";
import { say, show, withEffects } from "./utils";

const DEFENDED_TONE: Record<Defended, Tone> = { weak: "good", resists: "warn", immune: "warn", absorbs: "bad" };

/**
 * Takes HP from the enemy at `index` and wakes it up. If it falls, the hero is rewarded at once.
 * With a `damageType`, its defenses change the damage first (and say so), and a type in its `stoppedBy` stops its next regeneration.
 */
export function hurtEnemy(game: GameData, before: Turn, index: number, rolled: number, rng: Rng, damageType?: string): Turn {
  const enemy = before.enemies[index];
  if (!enemy || enemy.hp <= 0 || rolled <= 0) return before;
  const { damage, defended } = defend(game, enemy, rolled, damageType);
  let turn = before;
  if (defended && damageType) {
    const params = { enemy: nameOf(enemy), damageType: ref("damageType", damageType), damage: Math.abs(damage) };
    turn = say(turn, msg(`battle.${defended}`, params, DEFENDED_TONE[defended]));
  }
  if (damageType && enemy.regenerates && enemy.stoppedBy?.includes(damageType)) turn = withEffects(turn, { burned: { ...turn.effects.burned, [index]: true } });
  if (damage < 0) return { ...turn, enemies: turn.enemies.map((e, i) => (i === index ? { ...e, hp: Math.min(e.hp - damage, e.maxHp) } : e)) };
  if (damage === 0) return turn;
  const hurt = { ...enemy, hp: Math.max(enemy.hp - damage, 0) };
  const next = { ...turn, enemies: turn.enemies.map((e, i) => (i === index ? hurt : e)) };
  if (hurt.hp <= 0) return reward(game, show(next, msg("battle.victory", { enemy: nameOf(enemy) }, "good")), enemy, rng);
  if (!next.effects.asleep[index]) return next;
  return say(withEffects(next, { asleep: { ...next.effects.asleep, [index]: false } }), msg("battle.wakes", { enemy: nameOf(enemy) }));
}

/**
 * Heals the enemy at `index` by `amount` times the healing of its type, up to its max HP. Returns the HP it got back.
 * Healing that would hurt it (a negative `healing`) does nothing to enemies: they don't heal themselves to death.
 */
export function healEnemy(game: GameData, turn: Turn, index: number, amount: number): { turn: Turn; hp: number } {
  const enemy = turn.enemies[index];
  if (!enemy) return { turn, hp: 0 };
  const hp = Math.max(Math.min(Math.floor(amount * healingOf(game, enemy)), enemy.maxHp - enemy.hp), 0);
  if (hp === 0) return { turn, hp };
  return { turn: { ...turn, enemies: turn.enemies.map((e, i) => (i === index ? { ...e, hp: e.hp + hp } : e)) }, hp };
}

/** The weapon of a boss has its own words in the story. */
const dropMessage = (enemy: Enemy, { id, type }: Item): Message =>
  enemy.boss && type === "weapon" ? msg("boss.loot", { weapon: ref("item", id) }, "good") : msg("battle.drop", { enemy: nameOf(enemy), item: ref("item", id) }, "good");

/** XP, gold, what it drops and, for a boss, the title. Theirs to keep even if the hero then loses or flees. */
function reward(game: GameData, turn: Turn, enemy: Enemy, rng: Rng): Turn {
  const { xpReward: xp, goldReward: gold } = enemy;
  const before = turn.character;
  const leveled = gainXp(game, before, xp);
  const winner = addDefeated({ ...leveled, gold: leveled.gold + gold }, enemy.id);
  const { character, items } = collectDrops(game, winner, enemy, rng);
  return show(
    { ...turn, character },
    msg("battle.rewards", { xp, gold }, "good"),
    ...levelUpMessages(game, before, winner),
    ...items.map((item) => dropMessage(enemy, item)),
    ...(enemy.boss ? [line("boss.title", "good")] : []),
  );
}
