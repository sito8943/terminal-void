import { known, range, total, advantageDetail } from "@/lang/format";
import type { AdvantageRoll, DiceTexts } from "@/lang/types";

/** "14 + 5 = 19", and the d20 that didn't count when two were rolled. */
const d20 = ({ roll, bonus, advantage, ...rest }: AdvantageRoll): string =>
  `${total(roll, bonus)}${advantage ? ` (${advantage > 0 ? "advantage" : "disadvantage"}: ${advantageDetail({ roll, ...rest })})` : ""}`;

export const dice: DiceTexts = {
  explore: ({ roll, surpriseMax: s, battleMax: b, nothingMax: n }) =>
    known(roll, s, b, n)
      ? `🎲 Exploration roll: ${roll} (${range(1, s)} ambush · ${range(s + 1, b)} battle · ${range(b + 1, n)} nothing · ${range(n + 1, 20)} treasure)`
      : known(roll) ? `🎲 Exploration roll: ${roll}` : "",
  initiative: ({ name, ...p }) => `🎲 Initiative: ${name} ${d20(p)}`,
  attack: (p) => `🎲 ${d20(p)} vs armor ${p.ac}`,
  save: ({ dc, ...p }) => `save 🎲 ${d20({ other: 0, advantage: 0, ...p })} (resists on ${dc}+)`,
  watch: ({ roll, ambushMax, perfect }) =>
    known(roll, ambushMax, perfect)
      ? `🎲 Watch roll: ${roll} (ambush on ${range(1, ambushMax)}, perfect sleep on ${perfect})`
      : known(roll) ? `🎲 Watch roll: ${roll}` : "",
  flee: ({ roll, target }) => (known(roll, target) ? `🎲 ${roll} (escape on ${target}+)` : known(roll) ? `🎲 ${roll}` : ""),
  check: ({ roll, bonus, target }) => (known(roll, bonus, target) ? `🎲 ${roll} + ${bonus} = ${roll + bonus} (needs ${target})` : ""),
};
