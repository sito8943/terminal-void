import { isCaster, maxHp, maxMp, nameOf, SPELLS, spellsOf, type Character, type Enemy } from "@terminal-void/engine";
import { resolveName, type Locale } from "../lang";
import type { Option, ScreenView } from "./types";

/** One attack option per enemy standing (just "Attack" when there is only one), then the hero's spells. */
export function battleView(t: Locale, c: Character, enemies: Enemy[], heroFirst: boolean): ScreenView {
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

  const hero = sheet.fighterHp(c.name, c.hp, maxHp(c.stats, c.level));

  return {
    title: t.ui.titles.battle,
    tone: "bad",
    lines: [
      isCaster(c) ? `${hero}   ${sheet.mp(c.mp, maxMp(c.stats, c.level))}` : hero,
      ...standing.map(({ enemy, name }) => sheet.fighterHp(name, enemy.hp, maxHp(enemy.stats, enemy.level))),
      heroFirst ? sheet.actsFirst(c.name) : single && only ? sheet.actsFirst(only.name) : sheet.enemiesFirst,
    ],
    options: [
      ...attacks,
      ...spells,
      { label: options.usePotion, effect: { kind: "action", action: { type: "usePotion" } } },
      { label: options.flee, effect: { kind: "action", action: { type: "flee" } } },
    ],
  };
}
