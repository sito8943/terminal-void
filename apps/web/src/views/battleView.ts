import { maxHp, type Character, type Enemy } from "@terminal-void/engine";
import { t } from "../lang";
import type { ScreenView } from "./types";

export function battleView(c: Character, e: Enemy): ScreenView {
  return {
    title: t.titles.battle,
    tone: "bad",
    lines: [
      t.sheet.fighterHp(c.name, c.hp, maxHp(c.stats, c.level)),
      t.sheet.fighterHp(e.name, e.hp, maxHp(e.stats, e.level)),
    ],
    options: [
      { label: t.options.attack, effect: { kind: "action", action: { type: "attack" } } },
      { label: t.options.usePotion, effect: { kind: "action", action: { type: "usePotion" } } },
      { label: t.options.flee, effect: { kind: "action", action: { type: "flee" } } },
    ],
  };
}
