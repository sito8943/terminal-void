import type { RaceStats } from "@terminal-void/engine";
import { resolveName, type Locale } from "@/lang";
import { GAME } from "@/shared/lib/game";
import type { ScreenView } from "@/shared/views/types";
import { portraitOf, signed } from "@/shared/views/utils";

const BONUSES = ["hpPerLevel", "mpPerLevel", "initiative", "armor", "attackBonus"] as const;

/** "+1 HP per level, +2 to initiative". */
const bonusText = ({ raceBonus }: Locale["ui"]["sheet"], race: RaceStats): string =>
  BONUSES.flatMap((key) => (race[key] ? [raceBonus[key](signed(race[key]))] : [])).join(", ") || raceBonus.none;

export function raceView(t: Locale): ScreenView {
  return {
    title: t.ui.titles.race,
    tone: "good",
    lines: [...(t.ui.lines.raceStory ?? [])],
    options: Object.entries(GAME.races ?? {}).map(([raceKey, race]) => ({
      label: resolveName(t, { ref: "race", id: raceKey }),
      detail: bonusText(t.ui.sheet, race),
      portrait: portraitOf("races", raceKey),
      effect: { kind: "pickRace", raceKey },
    })),
  };
}
