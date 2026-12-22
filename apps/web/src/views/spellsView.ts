import { classSpells, maxMp, SPELLS, spellsOf, type Character } from "@terminal-void/engine";
import type { Locale } from "../lang";
import { SCREENS } from "../lib/screens";
import type { ScreenView } from "./types";
import { backOption, spellDetail } from "./utils";

/** The hero's spells, explained with their current dice, and the ones still to learn. Opened from the character sheet. */
export function spellsView(t: Locale, c: Character): ScreenView {
  return {
    title: t.ui.titles.spells,
    tone: "info",
    lines: [
      t.ui.sheet.mp(c.mp, maxMp(c.stats, c.level)),
      ...spellsOf(c).map((k) => {
        return `${t.ui.sheet.spellCost(t.content.spells[k].name, SPELLS[k].cost)}: ${spellDetail(t, c, k)}`;
      }),
      ...classSpells(c)
        .filter((k) => SPELLS[k].level > c.level)
        .map((k) => t.ui.sheet.learnedAt(SPELLS[k].level, t.content.spells[k].name)),
    ],
    options: [backOption(t, SCREENS.character)],
  };
}
