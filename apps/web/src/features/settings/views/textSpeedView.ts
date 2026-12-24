import type { Locale } from "@/lang";
import { LOOK } from "@/shared/lib/game";
import { SCREENS } from "@/shared/lib/screens";
import { TEXT_SPEEDS, type TextSpeed } from "@/shared/lib/settings";
import type { ScreenView } from "@/shared/views/types";

/** First time only: highlighting a speed types the sample with it; picking a speed saves it (even the default, so it isn't asked again) and goes on to auto-save, if the game asks about it, or to the title. */
export function textSpeedView(t: Locale, current: TextSpeed, asksAutoSave = LOOK.autoSave !== undefined): ScreenView {
  const { firstSpeed, speeds } = t.ui.settings;
  const next = asksAutoSave ? SCREENS.autoSave : SCREENS.title;
  const values = Object.keys(TEXT_SPEEDS) as TextSpeed[];
  return {
    title: firstSpeed.title,
    tone: "info",
    lines: [firstSpeed.sample(speeds[current])],
    question: firstSpeed.hint,
    startAt: values.indexOf(current),
    options: values.map((value) => ({
      label: speeds[value],
      preview: { lines: [firstSpeed.sample(speeds[value])], speed: value },
      effect: { kind: "setting", change: { key: "textSpeed", value }, then: next },
    })),
  };
}
