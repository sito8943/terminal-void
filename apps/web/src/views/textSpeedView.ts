import type { Locale } from "../lang";
import { SCREENS } from "../lib/screens";
import { TEXT_SPEEDS, type TextSpeed } from "../lib/settings";
import type { ScreenView } from "./types";

/** First time only: picking a speed types the sample again with it, until the player goes on. */
export function textSpeedView(t: Locale, current: TextSpeed): ScreenView {
  const { firstSpeed, speeds } = t.ui.settings;
  return {
    title: firstSpeed.title,
    tone: "info",
    lines: [firstSpeed.sample(speeds[current])],
    question: firstSpeed.hint,
    cursorKey: SCREENS.textSpeed,
    options: [
      ...(Object.keys(TEXT_SPEEDS) as TextSpeed[]).map(
        (value) => ({ label: speeds[value], effect: { kind: "setting", change: { key: "textSpeed", value } } }) as const,
      ),
      // Saves it even if the player keeps the default, so it isn't asked again.
      { label: firstSpeed.go, effect: { kind: "setting", change: { key: "textSpeed", value: current }, then: SCREENS.title } },
    ],
  };
}
