// What a damage type does to an enemy (its own defenses plus its type's) or to the hero (its race's). All of it is the game's data.

import { raceOf } from "../character";
import type { GameData } from "../game-data";
import type { Character, Defenses, Enemy, EnemyType } from "../types";
import { percentIn, type AmountList } from "./amounts";

/** How a hit was taken, when it wasn't plain damage. */
export type Defended = "weak" | "resists" | "immune" | "absorbs";

/** The enemy's type, if it has one the game knows. */
export const enemyTypeOf = (game: GameData, enemy: Enemy): EnemyType | undefined => (enemy.type ? game.enemyTypes?.[enemy.type] : undefined);

type Defender = Enemy | Character;

/** Everything whose lists count for this enemy or hero. */
const defensesOf = (game: GameData, target: Defender): (Defenses | undefined)[] =>
  "maxHp" in target ? [target, enemyTypeOf(game, target)] : [raceOf(game, target.race)];

/**
 * The damage the enemy or the hero really takes, rounded down; negative when it absorbs it (heals instead).
 * Absorbs beats immune, which beats the rest. In weak and resists the closest one says (an enemy's own over its type's),
 * and the two together multiply: in whole percents, so the rule's double and half still cancel out.
 */
export function defend(game: GameData, target: Defender, damage: number, damageType?: string): { damage: number; defended?: Defended } {
  if (!damageType) return { damage };
  const defenses = defensesOf(game, target);
  const lists = (list: "immune" | "absorbs"): boolean => defenses.some((own) => own?.[list]?.includes(damageType));
  if (lists("absorbs")) return { damage: -damage, defended: "absorbs" };
  if (lists("immune")) return { damage: 0, defended: "immune" };
  const percent = (list: AmountList): number => defenses.map((own) => percentIn(game, list, own?.[list], damageType)).find((one) => one !== undefined) ?? 0;
  const taken = (100 + percent("weak")) * (100 - percent("resists"));
  if (taken === 10000) return { damage };
  return { damage: Math.floor((damage * taken) / 10000), defended: taken > 10000 ? "weak" : "resists" };
}

/** Never sleeps: by itself or because of its type. */
export const isSleepless = (game: GameData, enemy: Enemy): boolean => !!(enemy.sleepless || enemyTypeOf(game, enemy)?.sleepless);

/** A condition never takes hold of it: its own immunities, and `asleep` on one that never sleeps. */
export const isConditionImmune = (game: GameData, enemy: Enemy, condition: string): boolean =>
  enemy.conditionImmunities?.includes(condition) === true || (condition === "asleep" && isSleepless(game, enemy));

/** How much of a heal the enemy gets: 0.5 is half, negative hurts (its type's; 1 if missing). */
export const healingOf = (game: GameData, enemy: Enemy): number => enemyTypeOf(game, enemy)?.healing ?? 1;
