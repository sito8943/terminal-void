// What a damage type does to an enemy (its own defenses plus its type's) or to the hero (its race's). All of it is the game's data.

import { raceOf } from "../character";
import type { GameData } from "../game-data";
import type { Character, Defenses, Enemy, EnemyType } from "../types";
import { percentIn, type AmountList } from "./amounts";

/** The type, then its group if it has one: what a defense can name to cover it. */
export const typeAndGroup = (game: Pick<GameData, "damageTypes">, damageType: string): string[] => {
  const group = game.damageTypes?.[damageType]?.of;
  return group === undefined ? [damageType] : [damageType, group];
};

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
 * Absorbs beats immune, which beats the rest; a group in any of them covers its types. In weak and resists, a type's own entry
 * (in either) replaces all its group's: Radiant 150 more is 250% even where Magical is 35 less, and weak 0 is plain damage. In
 * each list the closest one says (an enemy's own over its type's), and the two together multiply: in whole percents, so the
 * rule's double and half still cancel out. `passing`: defenses it has only for now (its conditions'), closer than all of its own.
 */
export function defend(game: GameData, target: Defender, damage: number, damageType?: string, passing: readonly Defenses[] = []): { damage: number; defended?: Defended } {
  if (!damageType) return { damage };
  const defenses = [...passing, ...defensesOf(game, target)];
  const ids = typeAndGroup(game, damageType);
  const lists = (list: "immune" | "absorbs"): boolean => defenses.some((own) => ids.some((id) => own?.[list]?.includes(id)));
  if (lists("absorbs")) return { damage: -damage, defended: "absorbs" };
  if (lists("immune")) return { damage: 0, defended: "immune" };
  const percent = (list: AmountList, id: string) => defenses.map((own) => percentIn(game, list, own?.[list], id)).find((one) => one !== undefined);
  const said = ids.map((id) => ({ weak: percent("weak", id), resists: percent("resists", id) })).find(({ weak, resists }) => weak !== undefined || resists !== undefined);
  const taken = (100 + (said?.weak ?? 0)) * (100 - (said?.resists ?? 0));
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
