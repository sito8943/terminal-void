import { known, range, total, advantageDetail } from "@/lang/format";
import type { AdvantageRoll, DiceTexts } from "@/lang/types";

/** "14 + 5 = 19", and the d20 that didn't count when two were rolled. */
const d20 = ({ roll, bonus, advantage, ...rest }: AdvantageRoll): string =>
  `${total(roll, bonus)}${advantage ? ` (${advantage > 0 ? "ventaja" : "desventaja"}: ${advantageDetail({ roll, ...rest })})` : ""}`;

export const dice: DiceTexts = {
  explore: ({ roll, surpriseMax: s, battleMax: b, nothingMax: n }) =>
    known(roll, s, b, n)
      ? `🎲 Tirada de exploración: ${roll} (${range(1, s)} emboscada · ${range(s + 1, b)} combate · ${range(b + 1, n)} nada · ${range(n + 1, 20)} tesoro)`
      : known(roll) ? `🎲 Tirada de exploración: ${roll}` : "",
  initiative: ({ name, ...p }) => `🎲 Iniciativa: ${name} ${d20(p)}`,
  attack: (p) => `🎲 ${d20(p)} contra armadura ${p.ac}`,
  save: ({ dc, ...p }) => `salvación 🎲 ${d20({ other: 0, advantage: 0, ...p })} (resiste con ${dc}+)`,
  watch: ({ roll, ambushMax, perfect }) =>
    known(roll, ambushMax, perfect)
      ? `🎲 Tirada de guardia: ${roll} (emboscada con ${range(1, ambushMax)}, noche perfecta con ${perfect})`
      : known(roll) ? `🎲 Tirada de guardia: ${roll}` : "",
  flee: ({ roll, target }) => (known(roll, target) ? `🎲 ${roll} (escapas con ${target}+)` : known(roll) ? `🎲 ${roll}` : ""),
  check: ({ roll, bonus, target }) => (known(roll, bonus, target) ? `🎲 ${roll} + ${bonus} = ${roll + bonus} (necesita ${target})` : ""),
};
