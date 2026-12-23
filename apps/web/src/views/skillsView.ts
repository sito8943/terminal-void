import { entryOf, type Character } from "@terminal-void/engine";
import { resolveName, type Locale } from "../lang";
import { classSkills, dataOf, skillsOf } from "../lib/engine";
import { SCREENS } from "../lib/screens";
import type { ScreenView } from "./types";
import { backOption, usesOf } from "./utils";

/** The hero's skills, explained, and the ones still to learn. Opened from the character sheet. */
export function skillsView(t: Locale, c: Character): ScreenView {
  return {
    title: t.ui.titles.skills,
    tone: "info",
    lines: [
      ...skillsOf(c).map((id) => t.ui.sheet.skill(resolveName(t, { ref: "skill", id }), usesOf(id), entryOf(t.content.skills, id)?.description ?? "")),
      ...classSkills(c)
        .filter((k) => dataOf("skills", k).level > c.level)
        .map((id) => t.ui.sheet.learnedAt(dataOf("skills", id).level, resolveName(t, { ref: "skill", id }))),
    ],
    options: [backOption(t, SCREENS.character)],
  };
}
