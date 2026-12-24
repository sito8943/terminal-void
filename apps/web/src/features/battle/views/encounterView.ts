import type { Character, Enemy } from "@terminal-void/engine";
import type { Locale } from "@/lang";
import type { ScreenView } from "@/shared/views/types";
import { checkPercent, heroLine, toFoe } from "@/shared/views/utils";

/** Enemies that haven't seen the hero: fight them or try to sneak past. */
export function encounterView(t: Locale, c: Character, enemies: Enemy[]): ScreenView {
  const { options, lines } = t.ui;
  return {
    title: t.ui.titles.encounter,
    tone: "warn",
    lines: [heroLine(t, c)],
    question: lines.fightOrSneak,
    foes: enemies.map((e) => toFoe(t, e)),
    options: [
      { label: options.fight, icon: "attack", tip: lines.fightTip, effect: { kind: "action", action: { type: "fight" } } },
      {
        label: options.sneak,
        icon: "sneak",
        detail: lines.sneakChance(checkPercent(c, "sneak")),
        tip: lines.sneakTip,
        effect: { kind: "action", action: { type: "sneak" } },
      },
    ],
  };
}
