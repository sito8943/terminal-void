import { maxHp, type Character, type Enemy } from "@terminal-void/engine";
import { resolveName, type Locale } from "../lang";
import type { ScreenView } from "./types";

export function battleView(t: Locale, c: Character, e: Enemy): ScreenView {
  return {
    title: t.ui.titles.battle,
    tone: "bad",
    lines: [
      t.ui.sheet.fighterHp(c.name, c.hp, maxHp(c.stats, c.level)),
      t.ui.sheet.fighterHp(resolveName(t, { ref: "enemy", id: e.id }), e.hp, maxHp(e.stats, e.level)),
    ],
    options: [
      { label: t.ui.options.attack, effect: { kind: "action", action: { type: "attack" } } },
      { label: t.ui.options.usePotion, effect: { kind: "action", action: { type: "usePotion" } } },
      { label: t.ui.options.flee, effect: { kind: "action", action: { type: "flee" } } },
    ],
  };
}
