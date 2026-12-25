import type { Character } from "@terminal-void/engine";
import { resolveName, type Locale } from "@/lang";
import { classSpells, dataOf, learnLevel, maxMp, spellsOf } from "@/shared/lib/engine";
import { SCREENS } from "@/shared/lib/screens";
import type { ScreenView } from "@/shared/views/types";
import { backOption, spellDetail } from "@/shared/views/utils";

/** The hero's spells, explained with their current dice, and the ones still to learn. Opened from the character sheet. */
export function spellsView(t: Locale, c: Character): ScreenView {
  return {
    title: t.ui.titles.spells,
    tone: "info",
    lines: [
      t.ui.sheet.mp(c.mp, maxMp(c.stats, c.level)),
      ...spellsOf(c).map((id) => {
        const { cost, hp } = dataOf("spells", id);
        const named = t.ui.sheet.spellCost(resolveName(t, { ref: "spell", id }), cost);
        return `${hp ? t.ui.sheet.hpCost(named, hp) : named}: ${spellDetail(t, c, id)}`;
      }),
      ...classSpells(c)
        .filter((k) => (learnLevel(dataOf("spells", k), c.stats.id) ?? 1) > c.level)
        .map((id) => t.ui.sheet.learnedAt(learnLevel(dataOf("spells", id), c.stats.id) ?? 1, resolveName(t, { ref: "spell", id }))),
    ],
    options: [backOption(t, SCREENS.character)],
  };
}
