import { shopOffers, type Character } from "@terminal-void/engine";
import { t } from "../lang";
import { BACK_OPTION } from "./constants";
import type { Option, ScreenView } from "./types";
import { buyAction } from "./utils";

export function shopView(c: Character): ScreenView {
  const offers: Option[] = shopOffers(c).map((o) => ({
    label: `${o.name.padEnd(11)} ${o.detail.padEnd(16)} ${o.price} g`,
    effect: { kind: "action", action: buyAction(o) },
  }));
  return {
    title: t.titles.shop,
    tone: "warn",
    lines: [t.sheet.goldWeapon(c.gold, c.weapon.name, c.weapon.damage)],
    options: [...offers, BACK_OPTION],
  };
}
