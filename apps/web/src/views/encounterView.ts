import type { Character, Enemy } from "@terminal-void/engine";
import type { Locale } from "../lang";
import type { ScreenView } from "./types";
import { checkPercent, enemyLine, heroLine } from "./utils";

/** Enemies that haven't seen the hero: fight them or try to sneak past. */
export function encounterView(t: Locale, c: Character, enemies: Enemy[]): ScreenView {
  const { options, lines } = t.ui;
  return {
    title: t.ui.titles.encounter,
    tone: "warn",
    lines: [heroLine(t, c), ...enemies.map((e) => enemyLine(t, e))],
    question: lines.fightOrSneak,
    enemies,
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
