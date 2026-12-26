import type { RaceStats } from "@terminal-void/engine";
import { conditionName, type Locale } from "@/lang";
import { damageTypeName } from "@/shared/views/utils";

const DEFENSES = ["weak", "resists", "immune", "absorbs"] as const;

/** What damage types and healing do to a race, one by one: "resists fire, cold", "50% of any healing". */
export const raceDefenses = (t: Locale, race: RaceStats): string[] => [
  ...DEFENSES.flatMap((key) => (race[key]?.length ? [t.ui.sheet.raceDefense[key](race[key].map((id) => damageTypeName(t, id) ?? id).join(", "))] : [])),
  ...(race.healing !== undefined && race.healing !== 1 ? [t.ui.sheet.raceHealing(Math.round(race.healing * 100))] : []),
  ...(race.conditionImmunities?.length ? [t.ui.sheet.raceNever(race.conditionImmunities.map((condition) => conditionName(t, condition).toLowerCase()).join(", "))] : []),
];
