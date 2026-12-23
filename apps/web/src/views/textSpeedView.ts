import type { Locale } from "../lang";
import { SCREENS } from "../lib/screens";
import { TEXT_SPEEDS, type TextSpeed } from "../lib/settings";
import type { ScreenView } from "./types";

/** First time only: highlighting a speed types the sample with it; picking a speed saves it (even the default, so it isn't asked again) and goes on to the title. */
export function textSpeedView(t: Locale, current: TextSpeed): ScreenView {
  const { firstSpeed, speeds } = t.ui.settings;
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
      effect: { kind: "setting", change: { key: "textSpeed", value }, then: SCREENS.title },
    })),
  };
}
