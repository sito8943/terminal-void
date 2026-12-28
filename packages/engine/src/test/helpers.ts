import { createGroup as createGroupOf, FULL_BUDGET, NO_EFFECTS, spawnGroup as spawnGroupOf } from "../battle";
import { createEngine } from "../engine";
import { flat } from "../dice";
import { bindGame } from "../game-data";
import type { Rng } from "../rng";
import type { BattlePhase, Character, GameState, Potion } from "../types";
import { TERMINAL_VOID, type ClassKey, type EnemyKey } from "./terminalVoid";

// The engine tests play Terminal Void: its content, and the engine already bound to it.
export * from "./terminalVoid";
export const {
  applyItem, ambushMax, areaOf, armorClass, attackBonus, bossNear, canCampIn, checkBonus, checkChance, checkFoe, checkTarget, createCharacter, createEnemy, createGame,
  scenarioOf, createWeapon, damageBonus, deserialize, featureChecks, featureHere, gainXp, groupsIn, heal, heroInitiative, isCaster, maxHp, maxMp, nameFor, newGame, npcName, npcsIn, pathTo, raceOf, rollCheck,
  rollEvent, sellPrice, shopHere, shopOffers, skillDice, skillsOf, sparOpponent, sparRules, spellDc, spellDice, spellsOf, step, titlesOf, xpToNextLevel,
} = createEngine(TERMINAL_VOID);
export const { createGroup, spawnGroup } = bindGame(TERMINAL_VOID, { createGroup: createGroupOf, spawnGroup: spawnGroupOf });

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
export const flatPotion = (hp = 30): Potion => ({ id: "potion", type: "potion", effect: { hp: flat(hp) } });

/**
 * Game with a level-1 hunter "Sito" (12 HP, AC 14, +7 to hit). Bow and potions are flat (4 + 3 = 7 damage per hit, potions
 * heal 30) so tests don't spend rolls on them; damage dice have their own tests.
 */
export const withHero = (overrides: Partial<Character> = {}): GameState => ({
  ...createGame(),
  character: {
    ...createCharacter("Sito", "hunter"),
    weapon: { id: "bow", type: "weapon", damage: flat(4) },
    inventory: [flatPotion(), flatPotion()],
    ...overrides,
  },
});

/** withHero, mid-battle on the hero's turn. The hero acts first unless `order` says otherwise. */
export function inBattle(enemies: EnemyKey | EnemyKey[], hero: Partial<Character> = {}, over: Partial<BattlePhase> = {}): GameState {
  const group = createGroup([enemies].flat());
  const phase: BattlePhase = { kind: "battle", enemies: group, order: ["hero", ...group.keys()], budget: FULL_BUDGET, effects: NO_EFFECTS, ...over };
  return { ...withHero(hero), phase };
}

/** A hero of this class and level at full HP and MP, with a flat weapon (4). */
export function heroOf(cls: ClassKey, level: number, over: Partial<Character> = {}): Character {
  const c = createCharacter("Ada", cls);
  return { ...c, level, hp: maxHp(c.stats, level), mp: maxMp(c.stats, level), weapon: { id: "test", type: "weapon", damage: flat(4) }, ...over };
}

export const keysOf = (r: { messages: { key: string }[] }): string[] => r.messages.map((m) => m.key);

/** rng value that makes d20 roll `n` (1–20). */
export const d = (n: number): number => (n - 1) / 20 + 0.01;

/** RNG for actions that must not roll. */
export const never: Rng = () => {
  throw new Error("rng should not be used");
};
