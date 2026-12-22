import { createGroup, NO_EFFECTS } from "../battle";
import { createCharacter } from "../character";
import type { EnemyKey } from "../data";
import { createGame } from "../game";
import type { Rng } from "../rng";
import { flat } from "../dice";
import type { Character, GameState, Item } from "../types";

/** RNG that returns the given values in order, cycling. */
export function seq(...values: number[]): Rng {
  let i = 0;
  return () => {
    const v = values[i % values.length];
    i += 1;
    return v ?? 0;
  };
}

/** Recursively freezes an object so any mutation throws (ESM is strict mode). */
export function deepFreeze<T>(value: T): T {
  if (typeof value === "object" && value !== null) {
    Object.values(value).forEach(deepFreeze);
    Object.freeze(value);
  }
  return value;
}

/** Flat potion (heals exactly `hp`, no roll). */
export const flatPotion = (hp = 30): Item => ({ id: "potion", type: "potion", effect: { hp: flat(hp) } });

/**
 * Game with a level-1 hunter "Sito" (80 HP). Bow and potions are flat (4 damage → 15 per hit,
 * potions heal 30) so tests don't spend rolls on them; damage dice have their own tests.
 */
export const withHero = (overrides: Partial<Character> = {}): GameState => ({
  ...createGame(),
  character: {
    ...createCharacter("Sito", "hunter"),
    weapon: { id: "bow", damage: flat(4) },
    inventory: [flatPotion(), flatPotion()],
    ...overrides,
  },
});

/** HP share of the enemies in test groups, so those battles take few turns. */
const TEST_GROUP_HP = 0.45;

/** withHero, mid-battle against level-1 enemies. */
export const inBattle = (enemies: EnemyKey | EnemyKey[], hero: Partial<Character> = {}, heroFirst = true): GameState => ({
  ...withHero(hero),
  phase: { kind: "battle", enemies: createGroup([enemies].flat(), 1, Array.isArray(enemies) && enemies.length > 1 ? TEST_GROUP_HP : 1), heroFirst, effects: NO_EFFECTS },
});

/** rng value that makes d20 roll `n` (1–20). */
export const d = (n: number): number => (n - 1) / 20 + 0.01;

/** Every strike lands as a normal hit: attack roll 11, dodge roll 1. */
export const hits = (): Rng => seq(d(11), d(1));

/** RNG for actions that must not roll. */
export const never: Rng = () => {
  throw new Error("rng should not be used");
};
