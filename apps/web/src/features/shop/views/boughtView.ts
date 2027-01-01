import type { Character } from "@terminal-void/engine";
import type { Locale } from "@/lang";
import { SCREENS } from "@/shared/lib/screens";
import { shopView } from "./shopView";
import { backOption, compareWeapon, itemPicture, weaponLabel } from "@/shared/views/utils";
import type { ScreenView } from "@/shared/views/types";

/** The weapon just bought (the newest in the bag): equip it now or keep it for later. */
export function boughtView(t: Locale, c: Character, room?: string): ScreenView {
  const weapon = c.spareWeapons.at(-1);
  if (!weapon) return shopView(t, c, room);
  const { sheet, lines, options } = t.ui;
  return {
    title: t.ui.titles.shop,
    tone: "warn",
    portrait: itemPicture(weapon.id),
    lines: [sheet.inBag(weaponLabel(t, weapon)), sheet.equipped(weaponLabel(t, c.weapon)), compareWeapon(t, c, weapon)],
    question: lines.equipNow,
    options: [
      { label: options.equipYes, icon: "accept", effect: { kind: "action", action: { type: "equip", id: weapon.id }, next: SCREENS.shop } },
      { ...backOption(t, SCREENS.shop), icon: "decline", label: options.equipNo },
    ],
  };
}
