import { armorClass, entryOf, type Character } from "@terminal-void/engine";
import { resolveName, type Locale } from "../lang";
import { attackBonus, attacksPerAction, isCaster, maxHp, maxMp, raceOf, skillsOf, spellsOf, titlesOf, xpToNextLevel } from "../lib/engine";
import { SCREENS } from "../lib/screens";
import { backOption, portraitOf, weaponStats } from "./utils";
import type { ScreenView } from "./types";

export function characterView(t: Locale, c: Character): ScreenView {
  const race = raceOf(c.race);
  const skills = skillsOf(c).map((id) => resolveName(t, { ref: "skill", id }));
  const spells = spellsOf(c).map((id) => resolveName(t, { ref: "spell", id }));
  const titles = titlesOf(c).map((k) => entryOf(t.content.titles, k) ?? k);
  return {
    title: t.ui.titles.character,
    tone: "info",
    portrait: portraitOf(race?.id),
    lines: [
      t.ui.sheet.character(c.name, c.level),
      ...(race ? [t.ui.sheet.race(resolveName(t, { ref: "race", id: race.id }))] : []),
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
      ...(skills.length > 0 ? [{ label: t.ui.options.skills, icon: "skills" as const, effect: { kind: "go" as const, screen: SCREENS.skills } }] : []),
      ...(spells.length > 0 ? [{ label: t.ui.options.spells, icon: "spells" as const, effect: { kind: "go" as const, screen: SCREENS.spells } }] : []),
      backOption(t),
    ],
  };
}
