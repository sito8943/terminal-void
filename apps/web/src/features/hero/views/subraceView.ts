import { resolveName, type Locale } from "@/lang";
import { playableSubracesOf, raceOf } from "@/shared/lib/engine";
import { SCREENS } from "@/shared/lib/screens";
import type { Option, ScreenView } from "@/shared/views/types";
import { backOption, portraitOf } from "@/shared/views/utils";
import { bonusText } from "./raceView";

/** Which of the race's playable subraces: each with what it has, its race's included. */
export function subraceView(t: Locale, race = ""): ScreenView {
  return {
    title: resolveName(t, { ref: "race", id: race }),
    tone: "good",
    lines: [...(t.ui.lines.subraceStory ?? [])],
    options: [
      ...playableSubracesOf(race).map<Option>((raceKey) => ({
        label: resolveName(t, { ref: "race", id: raceKey }),
        detail: bonusText(t, raceOf(raceKey) ?? { id: raceKey }),
        portrait: portraitOf("races", raceKey),
        effect: { kind: "pickRace", raceKey },
      })),
      backOption(t, SCREENS.race),
    ],
  };
}
