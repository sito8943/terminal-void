import { attackPower, formatDice, isCaster, maxHp, maxMp, spellDice, SKILLS, skillsOf, SPELLS, spellsOf, totalDefense, xpToNextLevel, type Character } from "@terminal-void/engine";
import { resolveName, type Locale } from "../lang";
import { backOption, weaponStats } from "./utils";
import type { ScreenView } from "./types";

export function characterView(t: Locale, c: Character): ScreenView {
  const spells = spellsOf(c).map((k) => t.ui.sheet.spell(t.content.spells[k].name, formatDice(spellDice(c, k)), SPELLS[k].cost));
  return {
    title: t.ui.titles.character,
    tone: "info",
    lines: [
      t.ui.sheet.character(c.name, c.level),
      t.ui.sheet.class(resolveName(t, { ref: "class", id: c.stats.id })),
      t.ui.sheet.hp(c.hp, maxHp(c.stats, c.level)),
      ...(isCaster(c) ? [t.ui.sheet.mp(c.mp, maxMp(c.stats, c.level))] : []),
      t.ui.sheet.atk(attackPower(c.stats, c.level)),
      t.ui.sheet.def(totalDefense(c)),
      t.ui.sheet.xp(c.xp, xpToNextLevel(c.level)),
      t.ui.sheet.gold(c.gold),
      t.ui.sheet.defeated(c.defeatedEnemies.map((id) => resolveName(t, { ref: "enemy", id })).join(", ")),
      t.ui.sheet.weapon(resolveName(t, { ref: "weapon", id: c.weapon.id }), weaponStats(t, c.weapon)),
      ...(spells.length > 0 ? [t.ui.sheet.spells(spells.join(", "))] : []),
      ...skillsOf(c).map((k) => t.ui.sheet.skill(t.content.skills[k].name, SKILLS[k].uses, t.content.skills[k].description)),
    ],
    options: [backOption(t)],
  };
}
