import { maxHp, type Character } from "@terminal-void/engine";
import type { Locale } from "../lang";
import { backOption, itemLabel } from "./utils";
import type { Option, ScreenView } from "./types";

export function inventoryView(t: Locale, c: Character): ScreenView {
  const items: Option[] = c.inventory.map((item, index) => ({
    label: itemLabel(t, item.id),
    effect: { kind: "action", action: { type: "useItem", index } },
  }));
  return {
    title: t.ui.titles.inventory,
    tone: "info",
    lines: [t.ui.sheet.hpGold(c.hp, maxHp(c.stats, c.level), c.gold), ...(items.length ? [] : [t.ui.lines.bagEmpty])],
    options: [...items, backOption(t)],
  };
}
