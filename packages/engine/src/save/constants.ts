/**
 * v5: D&D scale (HP, XP, turns). v4: the hero's room and respawn room. v3: weapon damage and item effects are dice. v2 (flat numbers), v1 (names, string log) and
 * Python saves are migrated.
 */
export const SAVE_VERSION = 5;

/** First version with the D&D scale; heroes from older ones are rescaled and lose the battle log, whose messages changed. */
export const DND_VERSION = 5;

/** XP to the next level before v5: this much per level. */
export const OLD_XP_PER_LEVEL = 50;

/** Enemies that another one replaced: whoever beat the old boss beat the current one. */
export const RENAMED_ENEMIES: Readonly<Record<string, string>> = { lich: "wight" };

/** Log messages that gained params: what the older ones meant (all of them are from Terminal Void). */
export const ADDED_PARAMS: Readonly<Record<string, object>> = {
  "battle.skill.dodge": { share: 0.5 },
  "battle.spell.shield": { spell: { ref: "spell", id: "shield" } },
};

export const TONES = ["info", "story", "good", "bad", "warn", "error"] as const;
