import { attackPower, defensePower, maxHp, xpToNextLevel, type Character } from "@terminal-void/engine";
import { t } from "../lang";
import { BACK_OPTION } from "./constants";
import type { ScreenView } from "./types";

export function characterView(c: Character): ScreenView {
  return {
    title: t.titles.character,
    tone: "info",
    lines: [
      t.sheet.character(c.name, c.level),
      t.sheet.class(c.stats.name),
      t.sheet.hp(c.hp, maxHp(c.stats, c.level)),
      t.sheet.atk(attackPower(c.stats, c.level)),
      t.sheet.def(defensePower(c.stats, c.level)),
      t.sheet.xp(c.xp, xpToNextLevel(c.level)),
      t.sheet.gold(c.gold),
      t.sheet.defeated(c.defeatedEnemies.join(", ")),
      t.sheet.weapon(c.weapon.name, c.weapon.damage),
    ],
    options: [BACK_OPTION],
  };
}
