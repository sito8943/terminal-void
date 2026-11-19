import { t } from "../lang";
import type { ScreenView } from "./types";

export function nameView(): ScreenView {
  return { title: t.titles.name, tone: "good", lines: [...t.lines.nameStory], options: [], prompt: "name" };
}
