import { resolveName, type Locale } from "@/lang";
import { GAME } from "@/shared/lib/game";
import { SCREENS } from "@/shared/lib/screens";
import { stepBefore } from "@/shared/lib/session/steps";
import type { Option, ScreenView } from "@/shared/views/types";
import { backOption, portraitOf } from "@/shared/views/utils";

/** Each gender shows its portrait of the race picked before. */
export function genderView(t: Locale, race?: string): ScreenView {
  return {
    title: t.ui.titles.gender,
    tone: "good",
    lines: [...(t.ui.lines.genderStory ?? [])],
    options: [
      ...Object.keys(GAME.genders ?? {}).map<Option>((genderKey) => ({
      label: resolveName(t, { ref: "gender", id: genderKey }),
      portrait: portraitOf("races", race, genderKey),
      effect: { kind: "pickGender", genderKey },
    })),
      backOption(t, stepBefore(SCREENS.gender)),
    ],
  };
}
