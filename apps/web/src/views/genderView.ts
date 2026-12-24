import { resolveName, type Locale } from "../lang";
import { GAME } from "../lib/game";
import type { ScreenView } from "./types";
import { portraitOf } from "./utils";

/** Each gender shows its portrait of the race picked before. */
export function genderView(t: Locale, race?: string): ScreenView {
  return {
    title: t.ui.titles.gender,
    tone: "good",
    lines: [...(t.ui.lines.genderStory ?? [])],
    options: Object.keys(GAME.genders ?? {}).map((genderKey) => ({
      label: resolveName(t, { ref: "gender", id: genderKey }),
      portrait: portraitOf("races", race, genderKey),
      effect: { kind: "pickGender", genderKey },
    })),
  };
}
