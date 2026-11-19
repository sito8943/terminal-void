/** v2: content by id + structured log messages. v1 (names, string log) and Python saves are migrated. */
export const SAVE_VERSION = 2;

export const STAT_KEYS = [
  "hp", "mp", "atk", "defense", "hpMultiplier", "mpMultiplier", "atkMultiplier", "defenseMultiplier",
] as const;

export const TONES = ["info", "story", "good", "bad", "warn", "error"] as const;
