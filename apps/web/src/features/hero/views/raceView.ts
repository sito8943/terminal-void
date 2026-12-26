import type { RaceStats } from "@terminal-void/engine";
import { raceOf, subracesOf } from "@/shared/lib/engine";
import { resolveName, type Locale } from "@/lang";
import { GAME } from "@/shared/lib/game";
import { SCREENS } from "@/shared/lib/screens";
import { stepBefore } from "@/shared/lib/session/steps";
import type { Option, ScreenView } from "@/shared/views/types";
import { backOption, portraitOf, signed } from "@/shared/views/utils";
import { raceDefenses } from "./utils";

const BONUSES = ["hpPerLevel", "mpPerLevel", "initiative", "armor", "attackBonus"] as const;

/** "+2 CON, +1 HP per level, resists poison". */
export const bonusText = (t: Locale, race: RaceStats): string => {
  const { raceBonus } = t.ui.sheet;
  const stats = Object.entries(race.stats ?? {}).flatMap(([stat, bonus]) => (bonus ? [`${signed(bonus)} ${t.content.stats?.[stat]?.short ?? stat}`] : []));
  return [...stats, ...BONUSES.flatMap((key) => (race[key] ? [raceBonus[key](signed(race[key]))] : [])), ...raceDefenses(t, race)].join(", ") || raceBonus.none;
};

export function raceView(t: Locale): ScreenView {
  return {
    title: t.ui.titles.race,
    tone: "good",
    lines: [...(t.ui.lines.raceStory ?? [])],
    options: [
      // Subraces are picked after their race.
      ...Object.entries(GAME.races ?? {}).filter(([, race]) => race.of === undefined).map<Option>(([raceKey, race]) => ({
      label: resolveName(t, { ref: "race", id: raceKey }),
      detail: subracesOf(raceKey).length > 0 ? subracesOf(raceKey).map((one) => resolveName(t, { ref: "race", id: one })).join(", ") : bonusText(t, raceOf(raceKey) ?? race),
      portrait: portraitOf("races", raceKey),
      effect: { kind: "pickRace", raceKey },
    })),
      backOption(t, stepBefore(SCREENS.race)),
    ],
  };
}
