import type { Character } from "@terminal-void/engine";
import { questsOption } from "@/features/quests";
import type { Locale } from "@/lang";
import { ambushMax, isCaster, maxHp, maxMp } from "@/shared/lib/engine";
import { SCREENS } from "@/shared/lib/screens";
import { WATCH_DIE_PERCENT } from "@/shared/views/constants";
import type { ScreenView } from "@/shared/views/types";

export function campView(t: Locale, c: Character, turns: number): ScreenView {
  return {
    title: t.ui.titles.camp,
    tone: "story",
    lines: [
      t.ui.sheet.hp(c.hp, maxHp(c.stats, c.level)),
      ...(isCaster(c) ? [t.ui.sheet.mp(c.mp, maxMp(c.stats, c.level))] : []),
      t.ui.sheet.campTurns(turns),
      t.ui.sheet.ambushRisk(ambushMax(turns) * WATCH_DIE_PERCENT),
    ],
    options: [
      { label: t.ui.options.rest, icon: "rest", effect: { kind: "action", action: { type: "rest" } } },
      { label: t.ui.options.inventory, icon: "inventory", effect: { kind: "go", screen: SCREENS.inventory } },
      { label: t.ui.options.character, icon: "character", effect: { kind: "go", screen: SCREENS.character } },
      ...questsOption(t),
      { label: t.ui.options.log, icon: "log", effect: { kind: "go", screen: SCREENS.log } },
      { label: t.ui.options.save, icon: "save", effect: { kind: "save" } },
      { label: t.ui.options.breakCamp, icon: "walk", effect: { kind: "action", action: { type: "breakCamp" } } },
    ],
  };
}
