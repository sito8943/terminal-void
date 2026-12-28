import { nameOf, type Character, type Enemy } from "@terminal-void/engine";
import { resolveName, type Locale } from "@/lang";
import { checkFoe, hasCheck } from "@/shared/lib/engine";
import type { ScreenView } from "@/shared/views/types";
import { checkPercent, heroLine, toFoe } from "@/shared/views/utils";

/** Enemies that haven't seen the hero: fight them or try to sneak past. */
export function encounterView(t: Locale, c: Character, enemies: Enemy[]): ScreenView {
  const { options, lines } = t.ui;
  const foe = hasCheck("sneak") ? enemies[checkFoe("sneak", enemies) ?? -1] : undefined;
  return {
    title: t.ui.titles.encounter,
    tone: "warn",
    lines: [heroLine(t, c)],
    question: lines.fightOrSneak,
    foes: enemies.map((e) => toFoe(t, e)),
    options: [
      { label: options.fight, icon: "attack", tip: lines.fightTip, effect: { kind: "action", action: { type: "fight" } } },
      // A game without a sneak check offers no way past.
      ...(hasCheck("sneak")
        ? [
            {
              label: options.sneak,
              icon: "sneak" as const,
              detail: lines.sneakChance(checkPercent(c, "sneak", enemies), foe && resolveName(t, nameOf(foe))),
              tip: lines.sneakTip,
              effect: { kind: "action" as const, action: { type: "sneak" as const } },
            },
          ]
        : []),
    ],
  };
}
