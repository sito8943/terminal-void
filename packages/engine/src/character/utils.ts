import type { ClassStats, RaceStats } from "../types";

/** The class's stats plus what the race adds. */
export function withRace(cls: ClassStats, race: RaceStats | undefined): ClassStats {
  if (!race) return { ...cls };
  const { hpPerLevel = 0, mpPerLevel = 0, initiative = 0, armor = 0, attackBonus = 0 } = race;
  return {
    ...cls,
    initiative: cls.initiative + initiative,
    ...(armor && { armor: cls.armor.map(([from, ac]) => [from, ac + armor] as const) }),
    ...(attackBonus && { attackBonus: (cls.attackBonus ?? 0) + attackBonus }),
    ...(hpPerLevel && { hpPerLevel: (cls.hpPerLevel ?? 0) + hpPerLevel }),
    ...(mpPerLevel && { mpPerLevel: (cls.mpPerLevel ?? 0) + mpPerLevel }),
  };
}
