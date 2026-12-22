import { SKILLS, skillsOf, type Character } from "@terminal-void/engine";
import type { Locale } from "../lang";
import { SCREENS } from "../lib/screens";
import type { ScreenView } from "./types";
import { backOption } from "./utils";

/** The hero's skills, explained. Opened from the character sheet. */
export function skillsView(t: Locale, c: Character): ScreenView {
  return {
    title: t.ui.titles.skills,
    tone: "info",
    lines: skillsOf(c).map((k) => t.ui.sheet.skill(t.content.skills[k].name, SKILLS[k].uses, t.content.skills[k].description)),
    options: [backOption(t, SCREENS.character)],
  };
}
