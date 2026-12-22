import { maxHp, nameOf, type Character, type Enemy } from "@terminal-void/engine";
import { resolveName, type Locale } from "../lang";
import type { Option, ScreenView } from "./types";

/** One attack option per enemy standing (just "Attack" when there is only one). */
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

  return {
    title: t.ui.titles.battle,
    tone: "bad",
    lines: [
      sheet.fighterHp(c.name, c.hp, maxHp(c.stats, c.level)),
      ...standing.map(({ enemy, name }) => sheet.fighterHp(name, enemy.hp, maxHp(enemy.stats, enemy.level))),
      heroFirst ? sheet.actsFirst(c.name) : single && only ? sheet.actsFirst(only.name) : sheet.enemiesFirst,
    ],
    options: [
      ...attacks,
      { label: options.usePotion, effect: { kind: "action", action: { type: "usePotion" } } },
      { label: options.flee, effect: { kind: "action", action: { type: "flee" } } },
    ],
  };
}
