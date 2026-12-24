import type { TipTexts } from "@/lang/types";

/** Shown once each, the first time it matters. */
export const tips: TipTexts = {
  encounter: "They haven't seen you. Fight to win XP and gold, or sneak past to avoid the fight. Sneaking can fail.",
  turn: "Each turn you have 1 action (attack, spell or flee) and 1 bonus action (a potion or certain skills).",
  armor: "An attack hits if a d20 plus a bonus reaches the target's armor. Missing is normal.",
  magic: "Spells spend MP. Those with no price are free. Resting in camp gives MP back.",
  camp: "Resting heals you, but enemies may ambush you, more likely each time. If you fall, you wake up here. You can also save your game here.",
  level: "New level: more max HP. Character, in camp, shows your numbers.",
};
