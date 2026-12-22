import { isCaster, maxHp, maxMp, nameOf, type Character, type Enemy } from "@terminal-void/engine";
import { resolveName, type Locale } from "../lang";
import type { ScreenView } from "./types";
import { checkPercent } from "./utils";

/** Enemies that haven't seen the hero: fight them or try to sneak past. */
export function encounterView(t: Locale, c: Character, enemies: Enemy[]): ScreenView {
  const { sheet, options, lines } = t.ui;
  const hero = sheet.fighterHp(c.name, c.hp, maxHp(c.stats, c.level));
  return {
    title: t.ui.titles.encounter,
    tone: "warn",
    lines: [
      isCaster(c) ? `${hero}   ${sheet.mp(c.mp, maxMp(c.stats, c.level))}` : hero,
      ...enemies.map((e) => sheet.fighterHp(sheet.enemyName(resolveName(t, nameOf(e)), e.level), e.hp, maxHp(e.stats, e.level))),
    ],
    question: lines.fightOrSneak,
    options: [
      { label: options.fight, detail: lines.fightDetail, effect: { kind: "action", action: { type: "fight" } } },
      {
        label: options.sneak,
        detail: lines.sneakDetail(checkPercent(c, "sneak")),
        effect: { kind: "action", action: { type: "sneak" } },
      },
    ],
  };
}
