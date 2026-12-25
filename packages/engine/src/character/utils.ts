import type { ClassStats, RaceStats } from "../types";

/** Scores with the bonuses added; a bonus to an stat without a score adds to 10. */
const withBonuses = (scores: Readonly<Record<string, number>>, bonuses: Readonly<Record<string, number>>): Record<string, number> => ({
  ...scores,
  ...Object.fromEntries(Object.entries(bonuses).map(([id, bonus]) => [id, (scores[id] ?? 10) + bonus])),
});

/** The class's stats plus what the race adds. */
export function withRace(cls: ClassStats, race: RaceStats | undefined): ClassStats {
  if (!race) return { ...cls };
  const { hpPerLevel = 0, mpPerLevel = 0, initiative = 0, armor = 0, attackBonus = 0, stats } = race;
  return {
    ...cls,
    ...(stats && { stats: withBonuses(cls.stats ?? {}, stats) }),
    ...((cls.initiative !== undefined || initiative) && { initiative: (cls.initiative ?? 0) + initiative }),
    ...(armor && { armor: cls.armor.map(([from, ac]) => [from, ac + armor] as const) }),
    ...(attackBonus && { attackBonus: (cls.attackBonus ?? 0) + attackBonus }),
    ...(hpPerLevel && { hpPerLevel: (cls.hpPerLevel ?? 0) + hpPerLevel }),
    ...(mpPerLevel && { mpPerLevel: (cls.mpPerLevel ?? 0) + mpPerLevel }),
  };
}
