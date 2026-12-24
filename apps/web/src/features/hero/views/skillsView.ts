import { entryOf, type Character } from "@terminal-void/engine";
import { resolveName, type Locale } from "@/lang";
import { classSkills, dataOf, skillsOf } from "@/shared/lib/engine";
import { SCREENS } from "@/shared/lib/screens";
import type { ScreenView } from "@/shared/views/types";
import { backOption, usesOf } from "@/shared/views/utils";

/** The hero's skills, explained, and the ones still to learn. Opened from the character sheet. */
export function skillsView(t: Locale, c: Character): ScreenView {
  return {
    title: t.ui.titles.skills,
    tone: "info",
    lines: [
      ...skillsOf(c).map((id) => t.ui.sheet.skill(resolveName(t, { ref: "skill", id }), usesOf(id), entryOf(t.content.skills, id)?.description ?? "")),
      ...classSkills(c)
        .filter((k) => (dataOf("skills", k).level ?? 1) > c.level)
        .map((id) => t.ui.sheet.learnedAt(dataOf("skills", id).level ?? 1, resolveName(t, { ref: "skill", id }))),
    ],
    options: [backOption(t, SCREENS.character)],
  };
}
