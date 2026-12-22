import { formatDice, maxMp, spellDice, SPELLS, spellsOf, type Character } from "@terminal-void/engine";
import type { Locale } from "../lang";
import { SCREENS } from "../lib/screens";
import type { ScreenView } from "./types";
import { backOption } from "./utils";

/** The hero's spells, explained with their current dice. Opened from the character sheet. */
export function spellsView(t: Locale, c: Character): ScreenView {
  return {
    title: t.ui.titles.spells,
    tone: "info",
    lines: [
      t.ui.sheet.mp(c.mp, maxMp(c.stats, c.level)),
      ...spellsOf(c).map((k) => {
        const { name, description } = t.content.spells[k];
        return `${t.ui.sheet.spellCost(name, SPELLS[k].cost)}: ${description(formatDice(spellDice(c, k)))}`;
      }),
    ],
    options: [backOption(t, SCREENS.character)],
  };
}
