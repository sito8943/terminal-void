import type { Enemy } from "../types";

/** The least XP of each challenge rating of 1 or more, as in D&D 5e: CR 1 gives 200, CR 30 gives 155000. */
const XP_BY_CR = [200, 450, 700, 1100, 1800, 2300, 2900, 3900, 5000, 5900, 7200, 8400, 10000, 11500, 13000, 15000, 18000, 20000, 22000, 25000, 33000, 41000, 50000, 62000, 75000, 90000, 105000, 120000, 135000, 155000];

/**
 * The level an enemy casts at, for cantrips and skills that grow with the level: its challenge rating, which comes from the XP it
 * gives, and 1 below CR 1. As in the 2024 Monster Manual, a monster has no level of its own: its numbers follow its CR. A sparring opponent is a hero: its own level.
 */
export const casterLevel = ({ xpReward, hero }: Pick<Enemy, "xpReward" | "hero">): number => hero?.level ?? Math.max(1, XP_BY_CR.filter((least) => xpReward >= least).length);
