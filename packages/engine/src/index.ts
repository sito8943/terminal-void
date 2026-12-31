// Engine = pure game logic. No DOM, no console, no Math.random, no timers, no fetch.
// UI and server call `step(state, action, rng)` and render what comes back.

export * from "./types";
export * from "./rng";
export * from "./stats";
export * from "./dice";
export * from "./game-data";
export * from "./engine";
export * from "./character";
export * from "./game";
export * from "./world";
export * from "./checks";
export * from "./features";
export * from "./explore";
export * from "./camp";
export * from "./names";
export { npcName, npcsIn } from "./npcs";
export * from "./quests";
export { canUseItem } from "./inventory";
export type * from "./inventory";
export * from "./shop";
export { SPAR_DEFAULTS, sparOpponent, sparRules } from "./spar";
export * from "./spells";
export * from "./skills";
export * from "./effects";
export { CONDITION_TURNS, DEFAULT_ADVANTAGE, FULL_BUDGET, MAX_GROUP, NO_EFFECTS } from "./battle";
export { DEFAULT_DAMAGE, typesIn, type DamagePart, type Defended } from "./damage";
export * from "./log";
export { nameOf } from "./messages";
export * from "./step";
export * from "./save";
