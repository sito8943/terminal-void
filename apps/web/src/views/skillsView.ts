import { classSkills, SKILLS, skillsOf, type Character } from "@terminal-void/engine";
import type { Locale } from "../lang";
import { SCREENS } from "../lib/screens";
import type { ScreenView } from "./types";
import { backOption, usesOf } from "./utils";

/** The hero's skills, explained, and the ones still to learn. Opened from the character sheet. */
export function skillsView(t: Locale, c: Character): ScreenView {
  return {
    title: t.ui.titles.skills,
    tone: "info",
    lines: [
      ...skillsOf(c).map((k) => t.ui.sheet.skill(t.content.skills[k].name, usesOf(k), t.content.skills[k].description)),
      ...classSkills(c)
        .filter((k) => SKILLS[k].level > c.level)
        .map((k) => t.ui.sheet.learnedAt(SKILLS[k].level, t.content.skills[k].name)),
    ],
    options: [backOption(t, SCREENS.character)],
  };
}
