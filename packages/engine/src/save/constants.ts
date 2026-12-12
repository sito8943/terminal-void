/**
 * v4: the hero's room and respawn room. v3: weapon damage and item effects are dice. v2 (flat numbers), v1 (names, string log) and
 * Python saves are migrated.
 */
export const SAVE_VERSION = 4;

export const STAT_KEYS = [
  "hp", "mp", "atk", "defense", "hpMultiplier", "mpMultiplier", "atkMultiplier", "defenseMultiplier",
] as const;

export const TONES = ["info", "story", "good", "bad", "warn", "error"] as const;
