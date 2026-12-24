import { known, range, total } from "@/lang/format";
import type { DiceTexts } from "@/lang/types";

/** "14 + 5 = 19", and the d20 that didn't count when two were rolled. */
const d20 = ({ roll, other, advantage, bonus }: { roll: number; other: number; advantage: number; bonus: number }): string =>
  `${total(roll, bonus)}${advantage ? ` (${advantage > 0 ? "advantage" : "disadvantage"}: ${roll}, ${other})` : ""}`;

export const dice: DiceTexts = {
  explore: ({ roll, surpriseMax: s, battleMax: b, nothingMax: n }) =>
    known(roll, s, b, n)
      ? `🎲 Exploration roll: ${roll} (${range(1, s)} ambush · ${range(s + 1, b)} battle · ${range(b + 1, n)} nothing · ${range(n + 1, 20)} treasure)`
      : known(roll) ? `🎲 Exploration roll: ${roll}` : "",
  initiative: ({ name, ...p }) => `🎲 Initiative: ${name} ${d20(p)}`,
  attack: (p) => `🎲 ${d20(p)} vs armor ${p.ac}`,
  save: ({ roll, bonus, dc }) => `save 🎲 ${total(roll, bonus)} (resists on ${dc}+)`,
  watch: ({ roll, ambushMax, perfect }) =>
    known(roll, ambushMax, perfect)
      ? `🎲 Watch roll: ${roll} (ambush on ${range(1, ambushMax)}, perfect sleep on ${perfect})`
      : known(roll) ? `🎲 Watch roll: ${roll}` : "",
  flee: ({ roll, target }) => (known(roll, target) ? `🎲 ${roll} (escape on ${target}+)` : known(roll) ? `🎲 ${roll}` : ""),
  check: ({ roll, bonus, target }) => (known(roll, bonus, target) ? `🎲 ${roll} + ${bonus} = ${roll + bonus} (needs ${target})` : ""),
};
