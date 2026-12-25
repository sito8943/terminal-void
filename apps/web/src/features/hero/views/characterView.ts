import { armorClass, type Character } from "@terminal-void/engine";
import { resolveName, titleName, type Locale } from "@/lang";
import { abilityScores, attackBonus, attacksPerAction, genderOf, heroSave, isCaster, maxHp, maxMp, raceOf, skillsOf, spellsOf, titlesOf, xpToNextLevel } from "@/shared/lib/engine";
import { SCREENS } from "@/shared/lib/screens";
import { backOption, heroPortrait, weaponStats } from "@/shared/views/utils";
import type { ScreenView } from "@/shared/views/types";
import { raceDefenses } from "./utils";

const signed = (n: number): string => (n >= 0 ? `+${n}` : `−${Math.abs(n)}`);

export function characterView(t: Locale, c: Character): ScreenView {
  const race = raceOf(c.race);
  const gender = genderOf(c.gender)?.id;
  const defenses = race ? raceDefenses(t, race) : [];
  const skills = skillsOf(c).map((id) => resolveName(t, { ref: "skill", id }));
  const spells = spellsOf(c).map((id) => resolveName(t, { ref: "spell", id }));
  const saves = (c.stats.saves ?? []).map((key) => `${t.content.abilities?.[key]?.name ?? t.ui.sheet.saveNames[key] ?? key} ${signed(heroSave(c, key))}`);
  const abilities = abilityScores(c).map(({ ability, score, modifier }) => `${t.content.abilities?.[ability]?.short ?? ability} ${score} (${signed(modifier)})`);
  const titles = titlesOf(c).map((k) => titleName(t, k, gender));
  return {
    title: t.ui.titles.character,
    tone: "info",
    portrait: heroPortrait(c),
    lines: [
      t.ui.sheet.character(c.name, c.level),
      ...(race ? [t.ui.sheet.race(resolveName(t, { ref: "race", id: race.id, gender }))] : []),
      ...(gender ? [t.ui.sheet.gender(resolveName(t, { ref: "gender", id: gender }))] : []),
      t.ui.sheet.class(resolveName(t, { ref: "class", id: c.stats.id, gender })),
      ...(titles.length > 0 ? [t.ui.sheet.titles(titles.join(", "))] : []),
      ...(abilities.length > 0 ? [t.ui.sheet.abilities(abilities.join(" · "))] : []),
      t.ui.sheet.hp(c.hp, maxHp(c.stats, c.level)),
      ...(isCaster(c) ? [t.ui.sheet.mp(c.mp, maxMp(c.stats, c.level))] : []),
      t.ui.sheet.attackBonus(attackBonus(c), attacksPerAction(c)),
      t.ui.sheet.ac(armorClass(c)),
      ...(defenses.length > 0 ? [t.ui.sheet.defenses(defenses.join("; "))] : []),
      ...(saves.length > 0 ? [t.ui.sheet.saves(saves.join(", "))] : []),
      t.ui.sheet.xp(c.xp, xpToNextLevel(c.level)),
      t.ui.sheet.gold(c.gold),
      t.ui.sheet.defeated(c.defeatedEnemies.map((id) => resolveName(t, { ref: "enemy", id })).join(", ")),
      t.ui.sheet.weapon(resolveName(t, { ref: "item", id: c.weapon.id }), weaponStats(t, c.weapon)),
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
