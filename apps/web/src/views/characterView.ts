import { armorClass, attackBonus, attacksPerAction, isCaster, maxHp, maxMp, skillsOf, spellsOf, titlesOf, xpToNextLevel, type Character } from "@terminal-void/engine";
import { resolveName, type Locale } from "../lang";
import { SCREENS } from "../lib/screens";
import { backOption, weaponStats } from "./utils";
import type { ScreenView } from "./types";

export function characterView(t: Locale, c: Character): ScreenView {
  const skills = skillsOf(c).map((k) => t.content.skills[k].name);
  const spells = spellsOf(c).map((k) => t.content.spells[k].name);
  const titles = titlesOf(c).map((k) => t.content.titles[k]);
  return {
    title: t.ui.titles.character,
    tone: "info",
    lines: [
      t.ui.sheet.character(c.name, c.level),
      t.ui.sheet.class(resolveName(t, { ref: "class", id: c.stats.id })),
      ...(titles.length > 0 ? [t.ui.sheet.titles(titles.join(", "))] : []),
      t.ui.sheet.hp(c.hp, maxHp(c.stats, c.level)),
      ...(isCaster(c) ? [t.ui.sheet.mp(c.mp, maxMp(c.stats, c.level))] : []),
      t.ui.sheet.attackBonus(attackBonus(c), attacksPerAction(c)),
      t.ui.sheet.ac(armorClass(c)),
      t.ui.sheet.xp(c.xp, xpToNextLevel(c.level)),
      t.ui.sheet.gold(c.gold),
      t.ui.sheet.defeated(c.defeatedEnemies.map((id) => resolveName(t, { ref: "enemy", id })).join(", ")),
      t.ui.sheet.weapon(resolveName(t, { ref: "weapon", id: c.weapon.id }), weaponStats(t, c.weapon)),
      ...(spells.length > 0 ? [t.ui.sheet.spells(spells.join(", "))] : []),
      ...(skills.length > 0 ? [t.ui.sheet.skills(skills.join(", "))] : []),
    ],
    options: [
      ...(skills.length > 0 ? [{ label: t.ui.options.skills, effect: { kind: "go" as const, screen: SCREENS.skills } }] : []),
      ...(spells.length > 0 ? [{ label: t.ui.options.spells, effect: { kind: "go" as const, screen: SCREENS.spells } }] : []),
      backOption(t),
    ],
  };
}
