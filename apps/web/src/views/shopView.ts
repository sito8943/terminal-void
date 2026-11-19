import { formatDice, shopOffers, type Character } from "@terminal-void/engine";
import { resolveName, type Locale } from "../lang";
import type { Option, ScreenView } from "./types";
import { backOption, buyAction, offerText } from "./utils";

export function shopView(t: Locale, c: Character): ScreenView {
  const offers: Option[] = shopOffers(c).map((o) => ({
    label: t.ui.sheet.shopOption(...offerText(t, o), o.price),
    effect: { kind: "action", action: buyAction(o) },
  }));
  return {
    title: t.ui.titles.shop,
    tone: "warn",
    lines: [t.ui.sheet.goldWeapon(c.gold, resolveName(t, { ref: "weapon", id: c.weapon.id }), formatDice(c.weapon.damage))],
    options: [...offers, backOption(t)],
  };
}
