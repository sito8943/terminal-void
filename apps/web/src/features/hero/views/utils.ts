import { typesIn, type DefenseAmounts, type RaceStats } from "@terminal-void/engine";
import { conditionName, type Locale } from "@/lang";
import { damageTypeName } from "@/shared/views/utils";

const DEFENSES = ["weak", "resists", "immune", "absorbs"] as const;

/** The names of a list's damage types, each with its percent when the race says one: "dark (20%)". */
const namesIn = (t: Locale, amounts: DefenseAmounts): string =>
  typesIn(amounts)
    .map((id) => {
      const name = damageTypeName(t, id) ?? id;
      return Array.isArray(amounts) ? name : `${name} (${(amounts as Readonly<Record<string, number>>)[id]}%)`;
    })
    .join(", ");

/** What damage types and healing do to a race, one by one: "resists fire, cold", "resists dark (20%)", "50% of any healing". */
export const raceDefenses = (t: Locale, race: RaceStats): string[] => [
  ...DEFENSES.flatMap((key) => {
    const amounts = race[key];
    return amounts !== undefined && typesIn(amounts).length > 0 ? [t.ui.sheet.raceDefense[key](namesIn(t, amounts))] : [];
  }),
  ...(race.healing !== undefined && race.healing !== 1 ? [t.ui.sheet.raceHealing(Math.round(race.healing * 100))] : []),
  ...(race.regeneratesHp ? [t.ui.sheet.raceRegenHp(Math.round(race.regeneratesHp * 100))] : []),
  ...(race.regeneratesMp ? [t.ui.sheet.raceRegenMp(Math.round(race.regeneratesMp * 100))] : []),
  ...(race.conditionImmunities?.length ? [t.ui.sheet.raceNever(race.conditionImmunities.map((condition) => conditionName(t, condition).toLowerCase()).join(", "))] : []),
];
