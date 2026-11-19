import { maxHp, type Character } from "@terminal-void/engine";
import { t } from "../lang";
import { BACK_OPTION } from "./constants";
import type { Option, ScreenView } from "./types";

export function inventoryView(c: Character): ScreenView {
  const items: Option[] = c.inventory.map((item, index) => ({
    label: `${item.name}  (${item.description})`,
    effect: { kind: "action", action: { type: "useItem", index } },
  }));
  return {
    title: t.titles.inventory,
    tone: "info",
    lines: [t.sheet.hpGold(c.hp, maxHp(c.stats, c.level), c.gold), ...(items.length ? [] : [t.lines.bagEmpty])],
    options: [...items, BACK_OPTION],
  };
}
