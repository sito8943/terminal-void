import { attackPower, formatDice, defensePower, maxHp, xpToNextLevel, type Character } from "@terminal-void/engine";
import { resolveName, type Locale } from "../lang";
import { backOption } from "./utils";
import type { ScreenView } from "./types";

export function characterView(t: Locale, c: Character): ScreenView {
  return {
    title: t.ui.titles.character,
    tone: "info",
    lines: [
      t.ui.sheet.character(c.name, c.level),
      t.ui.sheet.class(resolveName(t, { ref: "class", id: c.stats.id })),
      t.ui.sheet.hp(c.hp, maxHp(c.stats, c.level)),
      t.ui.sheet.atk(attackPower(c.stats, c.level)),
      t.ui.sheet.def(defensePower(c.stats, c.level)),
      t.ui.sheet.xp(c.xp, xpToNextLevel(c.level)),
      t.ui.sheet.gold(c.gold),
      t.ui.sheet.defeated(c.defeatedEnemies.map((id) => resolveName(t, { ref: "enemy", id })).join(", ")),
      t.ui.sheet.weapon(resolveName(t, { ref: "weapon", id: c.weapon.id }), formatDice(c.weapon.damage)),
    ],
    options: [backOption(t)],
  };
}
