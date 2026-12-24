import type { Locale } from "@/lang";
import { SCREENS } from "@/shared/lib/screens";
import { stepBefore } from "@/shared/lib/session/steps";
import type { ScreenView } from "@/shared/views/types";
import { backOption } from "@/shared/views/utils";

export function nameView(t: Locale): ScreenView {
  return { title: t.ui.titles.name, tone: "good", lines: [...t.ui.lines.nameStory], options: [backOption(t, stepBefore(SCREENS.name))], prompt: "name" };
}
