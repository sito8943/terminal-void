import type { Locale } from "@/lang";
import type { ScreenView } from "@/shared/views/types";

export function nameView(t: Locale): ScreenView {
  return { title: t.ui.titles.name, tone: "good", lines: [...t.ui.lines.nameStory], options: [], prompt: "name" };
}
