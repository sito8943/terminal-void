// What a damage type does to an enemy: its own defenses plus its type's. All of it is the game's data.

import type { GameData } from "../game-data";
import type { Defenses, Enemy, EnemyType } from "../types";
import { DEFAULT_DAMAGE } from "./constants";

/** How a hit was taken, when it wasn't plain damage. */
export type Defended = "weak" | "resists" | "immune" | "absorbs";

/** The enemy's type, if it has one the game knows. */
export const enemyTypeOf = (game: GameData, enemy: Enemy): EnemyType | undefined => (enemy.type ? game.enemyTypes?.[enemy.type] : undefined);

/** Whether the enemy, or its type, lists this damage type. */
const lists = (game: GameData, enemy: Enemy, list: keyof Defenses, damageType: string): boolean =>
  !!(enemy[list]?.includes(damageType) || enemyTypeOf(game, enemy)?.[list]?.includes(damageType));

/**
 * The damage the enemy really takes, rounded down; negative when it absorbs it (heals instead).
 * Absorbs beats immune, which beats the rest; weak and resists together cancel out.
 */
export function defend(game: GameData, enemy: Enemy, damage: number, damageType?: string): { damage: number; defended?: Defended } {
  if (!damageType) return { damage };
  if (lists(game, enemy, "absorbs", damageType)) return { damage: -damage, defended: "absorbs" };
  if (lists(game, enemy, "immune", damageType)) return { damage: 0, defended: "immune" };
  const weak = lists(game, enemy, "weak", damageType);
  if (weak === lists(game, enemy, "resists", damageType)) return { damage };
  const { weak: more, resists: less } = game.rules.damage ?? DEFAULT_DAMAGE;
  return weak ? { damage: Math.floor(damage * more), defended: "weak" } : { damage: Math.floor(damage * less), defended: "resists" };
}

/** Never sleeps: by itself or because of its type. */
export const isSleepless = (game: GameData, enemy: Enemy): boolean => !!(enemy.sleepless || enemyTypeOf(game, enemy)?.sleepless);

/** How much of a heal the enemy gets: 0.5 is half, negative hurts (its type's; 1 if missing). */
export const healingOf = (game: GameData, enemy: Enemy): number => enemyTypeOf(game, enemy)?.healing ?? 1;
