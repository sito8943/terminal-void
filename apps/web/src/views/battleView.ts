import { isCaster, maxHp, maxMp, nameOf, skillError, SKILLS, skillsOf, skillUsesLeft, SPELLS, spellsOf, type BattlePhase, type Character } from "@terminal-void/engine";
import { resolveName, type Locale } from "../lang";
import type { Option, ScreenView } from "./types";

/** One attack option per enemy standing (just "Attack" when there is only one), then the hero's spells and the skills that can be used now. */
export function battleView(t: Locale, c: Character, battle: BattlePhase): ScreenView {
  const { enemies, heroFirst, effects } = battle;
  const standing = enemies
    .map((enemy, target) => ({ enemy, target, name: resolveName(t, nameOf(enemy)) }))
    .filter(({ enemy }) => enemy.hp > 0);
  const [only, ...others] = standing;
  const single = others.length === 0;
  const { sheet, options } = t.ui;

  const attacks: Option[] = standing.map(({ target, name }) => ({
    label: single ? options.attack : t.ui.lines.attackTarget(name),
    effect: { kind: "action", action: { type: "attack", target } },
  }));

  const spells: Option[] = spellsOf(c).flatMap((spell): Option[] => {
    const { cost, target: aim } = SPELLS[spell];
    const name = t.content.spells[spell];
    if (aim !== "enemy") return [{ label: t.ui.lines.castSpell(name, cost), effect: { kind: "action", action: { type: "cast", spell } } }];
    return standing.map(({ target, name: enemy }) => ({
      label: t.ui.lines.castSpell(name, cost, single ? undefined : enemy),
      effect: { kind: "action", action: { type: "cast", spell, target } },
    }));
  });

  const skills: Option[] = skillsOf(c).flatMap((skill): Option[] => {
    const name = t.content.skills[skill].name;
    const left = skillUsesLeft(battle, skill);
    const aimed = SKILLS[skill].target === "enemy";
    const targets = aimed ? standing : standing.slice(0, 1);
    return targets
      .filter(({ target }) => skillError(c, battle, skill, target) === null)
      .map(({ target, name: enemy }) => ({
        label: t.ui.lines.useSkill(name, left, aimed && !single ? enemy : undefined),
        effect: { kind: "action", action: aimed ? { type: "skill", skill, target } : { type: "skill", skill } },
      }));
  });

  const tag = (text: string, on: boolean, label: string) => (on ? `${text}   (${label})` : text);
  const hero = sheet.fighterHp(c.name, c.hp, maxHp(c.stats, c.level));

  return {
    title: t.ui.titles.battle,
    tone: "bad",
    lines: [
      isCaster(c) ? `${hero}   ${sheet.mp(c.mp, maxMp(c.stats, c.level))}` : tag(hero, effects.hidden, sheet.hidden),
      ...standing.map(({ enemy, target, name }) =>
        tag(sheet.fighterHp(name, enemy.hp, maxHp(enemy.stats, enemy.level)), effects.marked === target, sheet.marked),
      ),
      heroFirst ? sheet.actsFirst(c.name) : single && only ? sheet.actsFirst(only.name) : sheet.enemiesFirst,
    ],
    options: [
      ...attacks,
      ...spells,
      ...skills,
      { label: options.usePotion, effect: { kind: "action", action: { type: "usePotion" } } },
      { label: options.flee, effect: { kind: "action", action: { type: "flee" } } },
    ],
  };
}
