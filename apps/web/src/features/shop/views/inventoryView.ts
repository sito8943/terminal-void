import type { Character } from "@terminal-void/engine";
import type { Locale } from "@/lang";
import { maxHp } from "@/shared/lib/engine";
import { backOption, compareWeapon, itemLabel, itemPicture, weaponLabel } from "@/shared/views/utils";
import type { Option, ScreenView } from "@/shared/views/types";

export function inventoryView(t: Locale, c: Character): ScreenView {
  const { sheet, lines } = t.ui;
  const items: Option[] = c.inventory.map((item, index) => ({
    label: itemLabel(t, item.id),
    picture: itemPicture(item.id),
    effect: { kind: "action", action: { type: "useItem", index } },
  }));
  const weapons: Option[] = c.spareWeapons.map((w) => ({
    label: lines.equip(weaponLabel(t, w)),
    detail: compareWeapon(t, c, w),
    picture: itemPicture(w.id),
    effect: { kind: "action", action: { type: "equip", id: w.id } },
  }));
  const options = [...items, ...weapons];
  return {
    title: t.ui.titles.inventory,
    tone: "info",
    lines: [
      sheet.hpGold(c.hp, maxHp(c.stats, c.level), c.gold),
      sheet.equipped(weaponLabel(t, c.weapon)),
      ...(options.length ? [] : [lines.bagEmpty]),
    ],
    options: [...options, backOption(t)],
  };
}
